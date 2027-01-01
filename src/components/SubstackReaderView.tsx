import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Quest } from '../data/quests';
import {
  ReaderArticle,
  ReaderFeedResponse,
  ReaderFontSize,
  STARTER_SUBSTACKS,
  SavedSubstack,
  formatPubDate,
  isSafeHttpsUrl,
} from '../utils/library';

interface SubstackReaderViewProps {
  savedSubstacks: SavedSubstack[];
  bookmarkedArticles: ReaderArticle[];
  readerFontSize: ReaderFontSize;
  activeReadQuest: Quest | null;
  activeConceptQuest: Quest | null;
  completedQuestIds: string[];
  onAddSubstack: (sub: SavedSubstack) => void;
  onRemoveSubstack: (host: string) => void;
  onToggleBookmark: (article: ReaderArticle) => void;
  onChangeFontSize: (size: ReaderFontSize) => void;
  onCompleteQuestFromReader: (quest: Quest, articleTitle: string) => void;
}

const FONT_SIZE_CLASSES: Record<ReaderFontSize, string> = {
  sm: 'text-[15px] leading-[1.75]',
  md: 'text-[17px] leading-[1.82]',
  lg: 'text-[19px] leading-[1.88]',
};

export function SubstackReaderView({
  savedSubstacks,
  bookmarkedArticles,
  readerFontSize,
  activeReadQuest,
  activeConceptQuest,
  completedQuestIds,
  onAddSubstack,
  onRemoveSubstack,
  onToggleBookmark,
  onChangeFontSize,
  onCompleteQuestFromReader,
}: SubstackReaderViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [activeHost, setActiveHost] = useState<string | null>(
    savedSubstacks[0]?.host ?? null,
  );
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [feed, setFeed] = useState<ReaderFeedResponse | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<ReaderArticle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSubstack = useCallback(
    async (handleOrUrl: string, shouldSave = true) => {
      const cleaned = handleOrUrl.trim();
      if (!cleaned) return;
      setLoading(true);
      setError('');
      setShowBookmarks(false);

      try {
        const res = await fetch(`/api/substack/feed?url=${encodeURIComponent(cleaned)}`);
        const data = (await res.json()) as ReaderFeedResponse & { error?: string };

        if (!res.ok) {
          setError(data.error || 'Could not load that Substack feed.');
          return;
        }

        const enrichedArticles: ReaderArticle[] = data.articles.map((a) => ({
          ...a,
          publicationHost: data.host,
          publicationTitle: data.title,
        }));

        setFeed({ ...data, articles: enrichedArticles });
        setActiveHost(data.host);
        setSelectedArticle(enrichedArticles[0] ?? null);

        if (shouldSave) {
          onAddSubstack({
            host: data.host,
            title: data.title,
            description: data.description,
            siteUrl: data.siteUrl,
            addedAt: new Date().toISOString(),
          });
        }
      } catch {
        setError('Unable to reach the reader service right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [onAddSubstack],
  );

  // Load the first saved Substack automatically when opening the Reader tab
  useEffect(() => {
    if (!feed && !loading && !showBookmarks && savedSubstacks.length > 0 && activeHost) {
      fetchSubstack(activeHost, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!urlInput.trim()) return;
    fetchSubstack(urlInput, true);
    setUrlInput('');
  };

  const handleSelectSaved = (host: string) => {
    setActiveHost(host);
    setShowBookmarks(false);
    fetchSubstack(host, false);
  };

  const handleRemove = (host: string) => {
    onRemoveSubstack(host);
    if (activeHost === host) {
      const remaining = savedSubstacks.filter((s) => s.host !== host);
      if (remaining.length > 0) {
        setActiveHost(remaining[0].host);
        fetchSubstack(remaining[0].host, false);
      } else {
        setActiveHost(null);
        setFeed(null);
        setSelectedArticle(null);
      }
    }
  };

  const visibleArticles = showBookmarks ? bookmarkedArticles : feed?.articles ?? [];
  const readQuestDone = activeReadQuest ? completedQuestIds.includes(activeReadQuest.id) : false;
  const conceptQuestDone = activeConceptQuest
    ? completedQuestIds.includes(activeConceptQuest.id)
    : false;

  const isSelectedBookmarked = selectedArticle
    ? bookmarkedArticles.some((b) => b.id === selectedArticle.id)
    : false;

  const safeExternalLink = isSafeHttpsUrl(selectedArticle?.link);

  return (
    <div className="space-y-6">
      {/* Add Substack Bar */}
      <section className="rounded-3xl bg-white border border-[#E6DFEC] p-5 sm:p-6 shadow-[0_6px_24px_rgba(47,42,56,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2F2A38]">
              Cozy Substack reader
            </h2>
            <p className="mt-1 text-sm text-[#5F576B]">
              Read public essays distraction-free without leaving BedQuest. Paste any <span className="font-mono text-xs text-[#4E455C]">name.substack.com</span> link or handle.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full md:w-auto md:min-w-[340px]">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="e.g. austinkleon.substack.com"
              aria-label="Substack URL or handle"
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF6EF] border border-[#E2D9EC] text-sm text-[#2F2A38] placeholder:text-[#8E859A] focus:outline-none focus:ring-2 focus:ring-[#7B6AA6]"
            />
            <button
              type="submit"
              disabled={loading || !urlInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] disabled:opacity-55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              Open
            </button>
          </form>
        </div>

        {/* Saved Publications Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {savedSubstacks.map((sub) => {
            const active = !showBookmarks && activeHost === sub.host;
            return (
              <div
                key={sub.host}
                className={`inline-flex items-center rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#EFEBF6] border-[#C5B6E2] text-[#3F3161]'
                    : 'bg-[#FAF6EF] border-[#E8E1D6] text-[#4E455C] hover:bg-[#F3EEE5]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectSaved(sub.host)}
                  className="min-h-[38px] pl-3.5 pr-2 py-1 text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  {sub.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(sub.host)}
                  aria-label={`Remove ${sub.title}`}
                  className="inline-flex items-center justify-center min-h-[38px] w-8 text-[#8A8196] hover:text-[#9F4E68] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setShowBookmarks(true);
              setSelectedArticle(bookmarkedArticles[0] ?? null);
              setError('');
            }}
            className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              showBookmarks
                ? 'bg-[#F7E8EC] border-[#E4BCC8] text-[#5B2E3D]'
                : 'bg-white border-[#E6DFEC] text-[#5F576B] hover:bg-[#FAF6EF]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            Saved ({bookmarkedArticles.length})
          </button>

          {activeHost && !showBookmarks && (
            <button
              type="button"
              onClick={() => fetchSubstack(activeHost, false)}
              disabled={loading}
              aria-label="Refresh feed"
              className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-xl text-xs font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
          )}
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-[#F7E8EC] px-4 py-2.5 text-sm text-[#6E3446]">
            {error}
          </p>
        )}
      </section>

      {/* Starter Suggestions when empty */}
      {!feed && !showBookmarks && !loading && (
        <section className="rounded-3xl bg-white border border-[#E6DFEC] p-6 sm:p-8">
          <div className="max-w-xl">
            <h3 className="font-display text-xl font-semibold text-[#2F2A38]">
              Pick a gentle publication to start reading
            </h3>
            <p className="mt-1.5 text-sm text-[#5F576B]">
              Or paste any Substack URL above. Articles load live and format cleanly for calm bed-rest reading.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {STARTER_SUBSTACKS.map((item) => (
              <button
                key={item.handle}
                type="button"
                onClick={() => fetchSubstack(item.handle, true)}
                className="text-left rounded-2xl bg-[#FAF6EF] border border-[#E8E1D6] p-4 hover:bg-[#F3EEF8] hover:border-[#C5B6E2] transition-colors cursor-pointer"
              >
                <p className="text-sm font-semibold text-[#2F2A38]">{item.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5F576B]">{item.note}</p>
                <p className="mt-2 text-[11px] font-mono text-[#63528C]">{item.handle}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Loading State */}
      {loading && (
        <div className="rounded-3xl bg-white border border-[#E6DFEC] p-12 text-center">
          <Loader2 className="w-7 h-7 mx-auto animate-spin text-[#7B6AA6]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#5F576B]">Fetching the latest essays…</p>
        </div>
      )}

      {/* Master-Detail Reader Workspace */}
      {!loading && (feed || showBookmarks) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Article List */}
          <aside
            aria-label={showBookmarks ? 'Saved articles' : 'Recent posts'}
            className="lg:col-span-4 space-y-2.5 lg:sticky lg:top-24"
          >
            <div className="flex items-baseline justify-between gap-2 px-1">
              <h3 className="font-display text-lg font-semibold text-[#2F2A38] truncate">
                {showBookmarks ? 'Saved essays' : feed?.title}
              </h3>
              <span className="text-xs font-mono-nums text-[#5F576B] shrink-0">
                {visibleArticles.length} posts
              </span>
            </div>

            {visibleArticles.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E6DFEC] p-6 text-center">
                <BookOpen className="w-6 h-6 mx-auto text-[#9B8FC0] stroke-[1.5]" aria-hidden="true" />
                <p className="mt-2 text-sm text-[#5F576B]">
                  {showBookmarks
                    ? 'Bookmark an essay while reading to keep it handy here.'
                    : 'No public RSS essays found for this publication.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
                {visibleArticles.map((article) => {
                  const selected = selectedArticle?.id === article.id;
                  return (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className={`w-full text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white border-[#C5B6E2] shadow-[0_4px_14px_rgba(123,106,166,0.08)]'
                          : 'bg-[#FAF6EF]/80 border-[#EAE3EE] hover:bg-white'
                      }`}
                    >
                      <h4 className="text-sm font-semibold text-[#2F2A38] leading-snug line-clamp-2">
                        {article.title}
                      </h4>
                      <p className="mt-1.5 text-xs text-[#5F576B] flex flex-wrap items-center gap-x-1.5">
                        {article.publishedAt && (
                          <span className="font-mono-nums">{formatPubDate(article.publishedAt)}</span>
                        )}
                        {article.publishedAt && <span aria-hidden="true">·</span>}
                        <span className="font-mono-nums">{article.readingMinutes} min read</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Distraction-Free Reading Pane */}
          <article className="lg:col-span-8 rounded-3xl bg-white border border-[#E6DFEC] p-6 sm:p-10 shadow-[0_8px_30px_rgba(47,42,56,0.04)]">
            {!selectedArticle ? (
              <div className="py-12 text-center">
                <p className="text-sm text-[#5F576B]">
                  Choose an essay on the left to begin reading.
                </p>
              </div>
            ) : (
              <>
                {/* Reading Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EFEAF3]">
                  <div className="flex items-center gap-2 text-xs text-[#5F576B] min-w-0">
                    {selectedArticle.publicationTitle && (
                      <span className="font-medium text-[#63528C] truncate max-w-[180px]">
                        {selectedArticle.publicationTitle}
                      </span>
                    )}
                    {selectedArticle.publicationTitle && <span aria-hidden="true">·</span>}
                    <span className="font-mono-nums whitespace-nowrap">
                      {selectedArticle.readingMinutes} min read
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Font Size Controls */}
                    <div
                      className="inline-flex items-center rounded-xl bg-[#F4F0F8] p-0.5"
                      role="group"
                      aria-label="Reading text size"
                    >
                      {(['sm', 'md', 'lg'] as ReaderFontSize[]).map((size, idx) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => onChangeFontSize(size)}
                          aria-label={`Set text size ${size}`}
                          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            readerFontSize === size
                              ? 'bg-white text-[#2F2A38] shadow-xs'
                              : 'text-[#5F576B] hover:text-[#2F2A38]'
                          }`}
                        >
                          {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(selectedArticle)}
                      aria-label={isSelectedBookmarked ? 'Remove bookmark' : 'Bookmark essay'}
                      className={`inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        isSelectedBookmarked
                          ? 'bg-[#F7E8EC] text-[#6A3848]'
                          : 'bg-[#F4F0F8] text-[#4E455C] hover:bg-[#E7E0F2]'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${isSelectedBookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      {isSelectedBookmarked ? 'Saved' : 'Save'}
                    </button>

                    {safeExternalLink && (
                      <a
                        href={safeExternalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] transition-colors whitespace-nowrap"
                      >
                        Original
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Article Header */}
                <header className="mt-7 max-w-[65ch]">
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#2F2A38] leading-tight [text-wrap:balance]">
                    {selectedArticle.title}
                  </h2>
                  {selectedArticle.subtitle && (
                    <p className="mt-3 text-base leading-relaxed text-[#5F576B]">
                      {selectedArticle.subtitle}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-[#5F576B]">
                    By <span className="text-[#2F2A38] font-medium">{selectedArticle.author}</span>
                    {selectedArticle.publishedAt && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono-nums">{formatPubDate(selectedArticle.publishedAt)}</span>
                      </>
                    )}
                  </p>
                </header>

                {/* Safe Structured Article Body (zero raw HTML injection) */}
                <div className={`mt-8 max-w-[65ch] space-y-5 text-[#352F40] ${FONT_SIZE_CLASSES[readerFontSize]}`}>
                  {selectedArticle.blocks.length === 0 ? (
                    <p className="text-sm text-[#5F576B]">
                      This post only includes a short preview in its public feed.{' '}
                      {safeExternalLink && (
                        <a
                          href={safeExternalLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#63528C] underline underline-offset-2"
                        >
                          Read the full essay on Substack
                        </a>
                      )}
                      .
                    </p>
                  ) : (
                    selectedArticle.blocks.map((block, index) => {
                      if (block.type === 'heading') {
                        return (
                          <h3
                            key={index}
                            className="font-display text-xl sm:text-2xl font-semibold text-[#2F2A38] pt-3 leading-snug"
                          >
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.type === 'quote') {
                        return (
                          <blockquote
                            key={index}
                            className="rounded-2xl bg-[#FAF6EF] px-5 py-4 italic text-[#4E455C] leading-relaxed"
                          >
                            {block.text}
                          </blockquote>
                        );
                      }
                      if (block.type === 'list-item') {
                        return (
                          <p key={index} className="pl-5 relative">
                            <span aria-hidden="true" className="absolute left-1 text-[#7B6AA6]">
                              ·
                            </span>
                            {block.text}
                          </p>
                        );
                      }
                      return <p key={index}>{block.text}</p>;
                    })
                  )}
                </div>

                {/* Quest Completion Footer */}
                <footer className="mt-10 pt-6 border-t border-[#EFEAF3] max-w-[65ch] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#2F2A38]">
                      Finished reading?
                    </p>
                    <p className="text-xs text-[#5F576B] mt-0.5">
                      Log this quiet reading moment to grow your plant.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeReadQuest &&
                      (readQuestDone ? (
                        <span className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#E4ECE5] text-[#3F5C46] text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Read quest done
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onCompleteQuestFromReader(activeReadQuest, selectedArticle.title)
                          }
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#5A7A62] text-white text-xs sm:text-sm font-semibold hover:bg-[#45624C] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Log Reading (+{activeReadQuest.xpReward} XP)
                        </button>
                      ))}

                    {activeConceptQuest &&
                      (conceptQuestDone ? (
                        <span className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#EFEBF6] text-[#4E3F73] text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Concept done
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onCompleteQuestFromReader(activeConceptQuest, selectedArticle.title)
                          }
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#7B6AA6] text-white text-xs sm:text-sm font-semibold hover:bg-[#63528C] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Log Concept (+{activeConceptQuest.xpReward} XP)
                        </button>
                      ))}

                    {!activeReadQuest && !activeConceptQuest && (
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(null)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#F4F0F8] text-[#4E455C] text-xs font-medium hover:bg-[#E7E0F2] cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        Back to list
                      </button>
                    )}
                  </div>
                </footer>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
