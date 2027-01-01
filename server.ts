import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_FEED_BYTES = 2 * 1024 * 1024; // 2 MB cap
const FETCH_TIMEOUT_MS = 9000;
const SUBSTACK_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.substack\.com$/;

export interface ArticleBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'list-item';
  text: string;
}

export interface ParsedArticle {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  publishedAt: string;
  link: string;
  imageUrl: string | null;
  readingMinutes: number;
  blocks: ArticleBlock[];
}

export interface ParsedFeed {
  title: string;
  description: string;
  host: string;
  feedUrl: string;
  siteUrl: string;
  articles: ParsedArticle[];
}

function normalizeSubstackFeedUrl(rawInput: string): { feedUrl: string; host: string; siteUrl: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  let candidate = trimmed;

  // Support shorthand handles like "@culturestudy" or "culturestudy"
  if (candidate.startsWith('@')) {
    candidate = candidate.slice(1);
  }
  if (/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(candidate)) {
    candidate = `https://${candidate.toLowerCase()}.substack.com/feed`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.username || parsed.password || parsed.port) return null;

  const host = parsed.hostname.toLowerCase();
  if (!SUBSTACK_HOST_RE.test(host)) return null;

  return {
    host,
    siteUrl: `https://${host}`,
    feedUrl: `https://${host}/feed`,
  };
}

function sanitizeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const decoded = decodeXmlEntities(raw.trim());
  try {
    const u = new URL(decoded);
    if (u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&rsquo;/gi, '\u2019')
    .replace(/&lsquo;/gi, '\u2018')
    .replace(/&rdquo;/gi, '\u201D')
    .replace(/&ldquo;/gi, '\u201C')
    .replace(/&mdash;/gi, '\u2014')
    .replace(/&ndash;/gi, '\u2013')
    .replace(/&hellip;/gi, '\u2026')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    });
}

function stripTagsToText(html: string): string {
  return decodeXmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTagContent(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = block.match(re);
  return match ? match[1] : '';
}

function htmlToSafeBlocks(rawHtml: string): ArticleBlock[] {
  const cleaned = rawHtml
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/<button[\s\S]*?<\/button>/gi, '')
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, '');

  const blockRe = /<(h[1-4]|p|blockquote|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const blocks: ArticleBlock[] = [];
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(cleaned)) !== null && blocks.length < 180) {
    const tag = match[1].toLowerCase();
    const text = stripTagsToText(match[2]);
    if (!text || text.length < 2) continue;

    // Filter out repetitive Substack newsletter boilerplate prompts
    if (/^(subscribe now|share this post|leave a comment|thanks for reading .* subscribe for free)$/i.test(text)) {
      continue;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      blocks.push({ type: 'heading', text });
    } else if (tag === 'blockquote') {
      blocks.push({ type: 'quote', text });
    } else if (tag === 'li') {
      blocks.push({ type: 'list-item', text });
    } else {
      blocks.push({ type: 'paragraph', text });
    }
  }

  if (blocks.length === 0) {
    const fallback = stripTagsToText(cleaned);
    if (fallback) {
      fallback
        .split(/\n{2,}/)
        .slice(0, 40)
        .forEach((para) => {
          const t = para.trim();
          if (t) blocks.push({ type: 'paragraph', text: t });
        });
    }
  }

  return blocks;
}

function estimateReadingMinutes(blocks: ArticleBlock[]): number {
  const words = blocks.reduce((acc, b) => acc + b.text.split(/\s+/).filter(Boolean).length, 0);
  return Math.max(1, Math.round(words / 210));
}

function parseRssFeed(xml: string, meta: { host: string; feedUrl: string; siteUrl: string }): ParsedFeed {
  const channelMatch = xml.match(/<channel\b[^>]*>([\s\S]*?)<\/channel>/i);
  const channelXml = channelMatch ? channelMatch[1] : xml;

  const firstItemIdx = channelXml.search(/<item\b/i);
  const headerXml = firstItemIdx >= 0 ? channelXml.slice(0, firstItemIdx) : channelXml;

  const feedTitle = stripTagsToText(extractTagContent(headerXml, 'title')) || meta.host;
  const feedDescription = stripTagsToText(extractTagContent(headerXml, 'description'));

  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const articles: ParsedArticle[] = [];
  let itemMatch: RegExpExecArray | null;

  while ((itemMatch = itemRe.exec(channelXml)) !== null && articles.length < 15) {
    const itemXml = itemMatch[1];
    const title = stripTagsToText(extractTagContent(itemXml, 'title'));
    if (!title) continue;

    const rawDescription = extractTagContent(itemXml, 'description');
    const rawContent = extractTagContent(itemXml, 'content:encoded');
    const subtitle = stripTagsToText(rawDescription).slice(0, 260);
    const author =
      stripTagsToText(extractTagContent(itemXml, 'dc:creator')) ||
      stripTagsToText(extractTagContent(itemXml, 'author')) ||
      feedTitle;
    const publishedAt = stripTagsToText(extractTagContent(itemXml, 'pubDate'));
    const rawLink = stripTagsToText(extractTagContent(itemXml, 'link'));
    const link = sanitizeHttpsUrl(rawLink) ?? meta.siteUrl;
    const guid = stripTagsToText(extractTagContent(itemXml, 'guid')) || link || title;

    const enclosureMatch = itemXml.match(/<enclosure\b[^>]*url=["']([^"']+)["'][^>]*>/i);
    const imageUrl = enclosureMatch ? sanitizeHttpsUrl(enclosureMatch[1]) : null;

    const blocks = htmlToSafeBlocks(rawContent || rawDescription);
    const readingMinutes = estimateReadingMinutes(blocks);

    articles.push({
      id: `${meta.host}::${guid.slice(0, 120)}`,
      title,
      subtitle,
      author,
      publishedAt,
      link,
      imageUrl,
      readingMinutes,
      blocks,
    });
  }

  return {
    title: feedTitle,
    description: feedDescription,
    host: meta.host,
    feedUrl: meta.feedUrl,
    siteUrl: meta.siteUrl,
    articles,
  };
}

async function fetchFeedTextWithGuards(feedUrl: string): Promise<string> {
  let currentUrl = feedUrl;

  for (let hop = 0; hop < 3; hop += 1) {
    const check = normalizeSubstackFeedUrl(currentUrl);
    if (!check) {
      throw new Error('Only public *.substack.com RSS feeds are supported.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let res: globalThis.Response;
    try {
      res = await fetch(check.feedUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.1',
          'User-Agent': 'BedQuestReader/1.0 (+cozy-reading-app)',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Redirect missing target URL.');
      const nextUrl = new URL(location, check.feedUrl);
      if (!SUBSTACK_HOST_RE.test(nextUrl.hostname.toLowerCase()) || nextUrl.protocol !== 'https:') {
        throw new Error('This publication redirected outside substack.com.');
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`Could not load feed (status ${res.status}). Check that the Substack exists.`);
    }

    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > MAX_FEED_BYTES) {
      throw new Error('Feed response is too large to display safely.');
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return await res.text();
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_FEED_BYTES) {
          await reader.cancel();
          throw new Error('Feed response exceeded safe size limit.');
        }
        chunks.push(value);
      }
    }

    const buffer = Buffer.concat(chunks);
    return buffer.toString('utf-8');
  }

  throw new Error('Too many redirects while loading the Substack feed.');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/substack/feed', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const normalized = normalizeSubstackFeedUrl(rawUrl);

    if (!normalized) {
      res.status(400).json({
        error: 'Please enter a valid Substack address like name.substack.com or a Substack handle.',
      });
      return;
    }

    try {
      const xml = await fetchFeedTextWithGuards(normalized.feedUrl);
      if (!/<rss\b|<channel\b|<feed\b/i.test(xml)) {
        res.status(502).json({
          error: 'That address did not return a readable Substack RSS feed.',
        });
        return;
      }

      const parsed = parseRssFeed(xml, normalized);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'The Substack feed took too long to respond. Please try again.'
          : err instanceof Error
          ? err.message
          : 'Unable to load that Substack feed right now.';
      res.status(502).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BedQuest server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BedQuest server:', err);
  process.exit(1);
});
