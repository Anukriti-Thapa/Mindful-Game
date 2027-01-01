import { getLocalDateKey } from '../data/quests';

export type JournalMood = 'peaceful' | 'tired' | 'hopeful' | 'tender' | 'grateful';

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: JournalMood | null;
  dateKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedSubstack {
  host: string;
  title: string;
  description: string;
  siteUrl: string;
  addedAt: string;
}

export interface ArticleBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'list-item';
  text: string;
}

export interface ReaderArticle {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  publishedAt: string;
  link: string;
  imageUrl: string | null;
  readingMinutes: number;
  blocks: ArticleBlock[];
  publicationHost?: string;
  publicationTitle?: string;
}

export interface ReaderFeedResponse {
  title: string;
  description: string;
  host: string;
  feedUrl: string;
  siteUrl: string;
  articles: ReaderArticle[];
}

export type ReaderFontSize = 'sm' | 'md' | 'lg';

const JOURNAL_KEY = 'bedquest_journal_v1';
const SUBSTACKS_KEY = 'bedquest_substacks_v1';
const BOOKMARKS_KEY = 'bedquest_bookmarks_v1';
const READER_PREF_KEY = 'bedquest_reader_pref_v1';

export const MOOD_OPTIONS: { id: JournalMood; label: string }[] = [
  { id: 'peaceful', label: 'Peaceful' },
  { id: 'tired', label: 'Tired' },
  { id: 'hopeful', label: 'Hopeful' },
  { id: 'tender', label: 'Tender' },
  { id: 'grateful', label: 'Grateful' },
];

export const JOURNAL_PROMPTS: { label: string; title: string; starter: string; questId?: string }[] = [
  {
    label: 'Daily check-in',
    title: 'How today feels',
    starter: 'Today my body feels ',
    questId: 'write-journal-entry',
  },
  {
    label: 'Plan tomorrow',
    title: 'One gentle plan for tomorrow',
    starter: 'Tomorrow, one small thing I would like to do is ',
    questId: 'plan-tomorrow',
  },
  {
    label: 'Small comfort',
    title: 'A quiet comfort today',
    starter: 'Something small that brought me ease today was ',
    questId: 'write-journal-entry',
  },
  {
    label: 'Note to self',
    title: 'A kind note to myself',
    starter: 'Right now, I want to remind myself that ',
    questId: 'write-journal-entry',
  },
];

export const STARTER_SUBSTACKS: { handle: string; label: string; note: string }[] = [
  {
    handle: 'annehelen.substack.com',
    label: 'Culture Study',
    note: 'Thoughtful essays on everyday life and rest',
  },
  {
    handle: 'suleika.substack.com',
    label: 'The Isolation Journals',
    note: 'Creative reflections and gentle journal prompts',
  },
  {
    handle: 'austinkleon.substack.com',
    label: 'Austin Kleon',
    note: 'Short Friday notes on creativity and curiosity',
  },
];

export function loadJournalEntries(): JournalEntry[] {
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is JournalEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.content === 'string' &&
        typeof item.dateKey === 'string',
    );
  } catch {
    return [];
  }
}

export function saveJournalEntries(entries: JournalEntry[]): void {
  try {
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadSavedSubstacks(): SavedSubstack[] {
  try {
    const raw = window.localStorage.getItem(SUBSTACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedSubstack =>
        Boolean(item) && typeof item.host === 'string' && typeof item.title === 'string',
    );
  } catch {
    return [];
  }
}

export function saveSubstacks(list: SavedSubstack[]): void {
  try {
    window.localStorage.setItem(SUBSTACKS_KEY, JSON.stringify(list));
  } catch {
    // Ignore gracefully
  }
}

export function loadBookmarkedArticles(): ReaderArticle[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ReaderArticle =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        Array.isArray(item.blocks),
    );
  } catch {
    return [];
  }
}

export function saveBookmarkedArticles(list: ReaderArticle[]): void {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list.slice(0, 25)));
  } catch {
    // Ignore gracefully
  }
}

export function loadReaderFontSize(): ReaderFontSize {
  try {
    const val = window.localStorage.getItem(READER_PREF_KEY);
    if (val === 'sm' || val === 'md' || val === 'lg') return val;
    return 'md';
  } catch {
    return 'md';
  }
}

export function saveReaderFontSize(size: ReaderFontSize): void {
  try {
    window.localStorage.setItem(READER_PREF_KEY, size);
  } catch {
    // Ignore gracefully
  }
}

export function isSafeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatEntryDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatPubDate(raw: string): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: parsed.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function createJournalEntryId(): string {
  return `journal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayKey(): string {
  return getLocalDateKey();
}
