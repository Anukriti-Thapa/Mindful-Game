import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  BLOOM_XP,
  DAILY_QUEST_TARGET,
  PredefinedXpReward,
  Quest,
  STAGE_UP_MESSAGES,
  formatReadableDate,
  getCoreQuestsForDate,
  getLocalDateKey,
  getStageDefinition,
  getStageForXp,
  pickCompletionMessage,
} from './data/quests';
import {
  BedQuestState,
  createInitialState,
  loadState,
  refreshForNewDay,
  saveState,
} from './utils/storage';
import {
  JournalEntry,
  ReaderArticle,
  ReaderFontSize,
  SavedSubstack,
  loadBookmarkedArticles,
  loadJournalEntries,
  loadReaderFontSize,
  loadSavedSubstacks,
  saveBookmarkedArticles,
  saveJournalEntries,
  saveReaderFontSize,
  saveSubstacks,
} from './utils/library';
import {
  playBloomFanfare,
  playQuestCompleteChime,
  playSkipTick,
  playStageUpChime,
} from './utils/sound';
import { PlantStageCard } from './components/PlantStageCard';
import { QuestCard } from './components/QuestCard';
import { CustomQuestModal } from './components/CustomQuestModal';
import { BloomModal } from './components/BloomModal';
import { GrowthGuide } from './components/GrowthGuide';
import { JournalView } from './components/JournalView';
import { SubstackReaderView } from './components/SubstackReaderView';

type AppView = 'today' | 'journal' | 'reader';

interface ToastBanner {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'sage' | 'lavender' | 'blush';
}

function getInAppActionForQuest(quest: Quest): { label: string; kind: 'journal' | 'reader' } | undefined {
  if (quest.id === 'write-journal-entry') return { label: 'Write in Journal', kind: 'journal' };
  if (quest.id === 'plan-tomorrow') return { label: 'Plan in Journal', kind: 'journal' };
  if (quest.id === 'read-two-pages') return { label: 'Open Reader', kind: 'reader' };
  if (quest.id === 'learn-new-concept') return { label: 'Read Substack', kind: 'reader' };
  return undefined;
}

export default function App() {
  const [state, setState] = useState<BedQuestState>(() => loadState());
  const [activeView, setActiveView] = useState<AppView>('today');
  const [journalPromptKind, setJournalPromptKind] = useState<'journal' | 'plan' | null>(null);

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => loadJournalEntries());
  const [savedSubstacks, setSavedSubstacks] = useState<SavedSubstack[]>(() => loadSavedSubstacks());
  const [bookmarkedArticles, setBookmarkedArticles] = useState<ReaderArticle[]>(() =>
    loadBookmarkedArticles(),
  );
  const [readerFontSize, setReaderFontSize] = useState<ReaderFontSize>(() => loadReaderFontSize());

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [bloomModalOpen, setBloomModalOpen] = useState(false);
  const [justLeveledKey, setJustLeveledKey] = useState(0);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist game state and in-app library data locally
  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveJournalEntries(journalEntries);
  }, [journalEntries]);

  useEffect(() => {
    saveSubstacks(savedSubstacks);
  }, [savedSubstacks]);

  useEffect(() => {
    saveBookmarkedArticles(bookmarkedArticles);
  }, [bookmarkedArticles]);

  useEffect(() => {
    saveReaderFontSize(readerFontSize);
  }, [readerFontSize]);

  // Refresh quests seamlessly when the local calendar day changes
  useEffect(() => {
    const checkDayRollover = () => {
      const today = getLocalDateKey();
      setState((prev) => {
        if (prev.lastQuestDate === today) return prev;
        return refreshForNewDay(prev, today);
      });
    };

    const interval = window.setInterval(checkDayRollover, 60_000);
    document.addEventListener('visibilitychange', checkDayRollover);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkDayRollover);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((banner: Omit<ToastBanner, 'id'>) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ ...banner, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3800);
  }, []);

  const allCoreQuestsToday = useMemo(
    () => getCoreQuestsForDate(state.lastQuestDate),
    [state.lastQuestDate],
  );

  const visibleCoreQuests = useMemo(() => {
    const active = allCoreQuestsToday.filter((q) => !state.skippedQuestIds.includes(q.id));
    return active.slice(0, DAILY_QUEST_TARGET);
  }, [allCoreQuestsToday, state.skippedQuestIds]);

  const customQuestsAsQuests: Quest[] = useMemo(
    () =>
      state.customQuests.map((cq) => ({
        id: cq.id,
        title: cq.title,
        description: cq.description,
        durationMinutes: cq.durationMinutes,
        xpReward: cq.xpReward,
        isCustom: true,
      })),
    [state.customQuests],
  );

  const displayedQuests = useMemo(
    () => [...customQuestsAsQuests, ...visibleCoreQuests],
    [customQuestsAsQuests, visibleCoreQuests],
  );

  const completedTodayCount = useMemo(
    () => displayedQuests.filter((q) => state.completedQuestIds.includes(q.id)).length,
    [displayedQuests, state.completedQuestIds],
  );

  const currentStageDef = useMemo(
    () => getStageDefinition(state.plantStage),
    [state.plantStage],
  );

  // Locate quests eligible for direct in-app completion (visible today or in today's core pool)
  const activeJournalQuest = useMemo(
    () => visibleCoreQuests.find((q) => q.id === 'write-journal-entry') ?? allCoreQuestsToday.find((q) => q.id === 'write-journal-entry') ?? null,
    [visibleCoreQuests, allCoreQuestsToday],
  );
  const activePlanQuest = useMemo(
    () => visibleCoreQuests.find((q) => q.id === 'plan-tomorrow') ?? allCoreQuestsToday.find((q) => q.id === 'plan-tomorrow') ?? null,
    [visibleCoreQuests, allCoreQuestsToday],
  );
  const activeReadQuest = useMemo(
    () => visibleCoreQuests.find((q) => q.id === 'read-two-pages') ?? allCoreQuestsToday.find((q) => q.id === 'read-two-pages') ?? null,
    [visibleCoreQuests, allCoreQuestsToday],
  );
  const activeConceptQuest = useMemo(
    () => visibleCoreQuests.find((q) => q.id === 'learn-new-concept') ?? allCoreQuestsToday.find((q) => q.id === 'learn-new-concept') ?? null,
    [visibleCoreQuests, allCoreQuestsToday],
  );

  const readableDate = useMemo(() => {
    const [year, month, day] = state.lastQuestDate.split('-').map(Number);
    if (year && month && day) {
      return formatReadableDate(new Date(year, month - 1, day));
    }
    return formatReadableDate();
  }, [state.lastQuestDate]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const handleCompleteQuest = useCallback(
    (quest: Quest, customSubtitle?: string) => {
      const prev = stateRef.current;
      if (prev.completedQuestIds.includes(quest.id)) {
        return;
      }

      const previousStage = prev.plantStage;
      const nextXp = prev.totalXp + quest.xpReward;
      const nextStage = getStageForXp(nextXp);
      const leveledUp = nextStage !== previousStage;
      const justBloomed = previousStage !== 'flower' && nextXp >= BLOOM_XP;

      setState((current) => {
        if (current.completedQuestIds.includes(quest.id)) return current;
        const computedXp = current.totalXp + quest.xpReward;
        const computedStage = getStageForXp(computedXp);
        const computedBloomed = current.plantStage !== 'flower' && computedXp >= BLOOM_XP;
        return {
          ...current,
          totalXp: computedXp,
          plantStage: computedStage,
          completedQuestIds: [...current.completedQuestIds, quest.id],
          totalQuestsCompleted: current.totalQuestsCompleted + 1,
          gardensBloomed: computedBloomed ? current.gardensBloomed + 1 : current.gardensBloomed,
          bloomModalDismissedForRun: computedBloomed ? false : current.bloomModalDismissedForRun,
        };
      });

      if (prev.soundEnabled) {
        if (justBloomed) playBloomFanfare();
        else if (leveledUp) playStageUpChime();
        else playQuestCompleteChime();
      }

      if (leveledUp) {
        setJustLeveledKey((k) => k + 1);
      }

      if (justBloomed) {
        window.setTimeout(() => setBloomModalOpen(true), 280);
        showToast({
          title: `+${quest.xpReward} XP · ${STAGE_UP_MESSAGES.flower}`,
          tone: 'blush',
        });
      } else if (leveledUp) {
        showToast({
          title: `+${quest.xpReward} XP · ${STAGE_UP_MESSAGES[nextStage]}`,
          tone: 'lavender',
        });
      } else {
        showToast({
          title: `+${quest.xpReward} XP earned`,
          subtitle: customSubtitle || pickCompletionMessage(quest.id, nextXp),
          tone: 'sage',
        });
      }
    },
    [showToast],
  );

  const handleOpenInAppForQuest = useCallback((quest: Quest) => {
    if (quest.id === 'write-journal-entry') {
      setJournalPromptKind('journal');
      setActiveView('journal');
    } else if (quest.id === 'plan-tomorrow') {
      setJournalPromptKind('plan');
      setActiveView('journal');
    } else if (quest.id === 'read-two-pages' || quest.id === 'learn-new-concept') {
      setActiveView('reader');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveJournalEntry = useCallback(
    (entry: JournalEntry, linkedQuest: Quest | null) => {
      setJournalEntries((prev) => {
        const idx = prev.findIndex((item) => item.id === entry.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = entry;
          return copy;
        }
        return [entry, ...prev];
      });

      if (linkedQuest) {
        handleCompleteQuest(linkedQuest, 'Journal entry saved right inside BedQuest.');
      } else {
        showToast({
          title: 'Journal entry saved',
          subtitle: 'Stored privately in your browser.',
          tone: 'sage',
        });
      }
    },
    [handleCompleteQuest, showToast],
  );

  const handleDeleteJournalEntry = useCallback((entryId: string) => {
    setJournalEntries((prev) => prev.filter((item) => item.id !== entryId));
  }, []);

  const handleAddSubstack = useCallback((sub: SavedSubstack) => {
    setSavedSubstacks((prev) => {
      const filtered = prev.filter((item) => item.host !== sub.host);
      return [sub, ...filtered];
    });
  }, []);

  const handleRemoveSubstack = useCallback((host: string) => {
    setSavedSubstacks((prev) => prev.filter((item) => item.host !== host));
  }, []);

  const handleToggleBookmark = useCallback(
    (article: ReaderArticle) => {
      setBookmarkedArticles((prev) => {
        const exists = prev.some((item) => item.id === article.id);
        if (exists) {
          showToast({ title: 'Removed from saved essays', tone: 'lavender' });
          return prev.filter((item) => item.id !== article.id);
        }
        showToast({ title: 'Saved essay for later', tone: 'sage' });
        return [article, ...prev];
      });
    },
    [showToast],
  );

  const handleCompleteQuestFromReader = useCallback(
    (quest: Quest, articleTitle: string) => {
      const shortTitle =
        articleTitle.length > 42 ? `${articleTitle.slice(0, 42).trim()}…` : articleTitle;
      handleCompleteQuest(quest, `Finished reading “${shortTitle}”.`);
    },
    [handleCompleteQuest],
  );

  const handleSkipQuest = useCallback(
    (questId: string) => {
      const prev = stateRef.current;
      if (prev.completedQuestIds.includes(questId) || prev.skippedQuestIds.includes(questId)) {
        return;
      }

      if (prev.soundEnabled) playSkipTick();

      const nextSkipped = [...prev.skippedQuestIds, questId];
      const remainingCount = allCoreQuestsToday.filter((q) => !nextSkipped.includes(q.id)).length;

      setState((current) => {
        if (current.completedQuestIds.includes(questId) || current.skippedQuestIds.includes(questId)) {
          return current;
        }
        return {
          ...current,
          skippedQuestIds: [...current.skippedQuestIds, questId],
        };
      });

      showToast({
        title:
          remainingCount >= DAILY_QUEST_TARGET
            ? 'Quest skipped · Replaced with another gentle option'
            : 'Quest skipped · Always okay to rest',
        tone: 'lavender',
      });
    },
    [allCoreQuestsToday, showToast],
  );

  const handleRestoreSkipped = useCallback(() => {
    setState((prev) => ({
      ...prev,
      skippedQuestIds: [],
    }));
    showToast({
      title: 'Skipped quests restored',
      tone: 'sage',
    });
  }, [showToast]);

  const handleAddCustomQuest = useCallback(
    (payload: {
      title: string;
      description: string;
      durationMinutes: number;
      xpReward: PredefinedXpReward;
    }) => {
      const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setState((prev) => ({
        ...prev,
        customQuests: [
          {
            id,
            title: payload.title,
            description: payload.description,
            durationMinutes: payload.durationMinutes,
            xpReward: payload.xpReward,
            createdAt: getLocalDateKey(),
          },
          ...prev.customQuests,
        ],
      }));
      showToast({
        title: `Added "${payload.title}"`,
        subtitle: `Worth +${payload.xpReward} XP when completed`,
        tone: 'sage',
      });
    },
    [showToast],
  );

  const handleDeleteCustomQuest = useCallback((questId: string) => {
    setState((prev) => ({
      ...prev,
      customQuests: prev.customQuests.filter((cq) => cq.id !== questId),
    }));
  }, []);

  const handleRestartGame = useCallback(() => {
    setBloomModalOpen(false);
    setJustLeveledKey((k) => k + 1);
    setState((prev) => {
      const fresh = createInitialState(getLocalDateKey());
      return {
        ...fresh,
        customQuests: prev.customQuests,
        gardensBloomed: prev.gardensBloomed,
        soundEnabled: prev.soundEnabled,
      };
    });
    showToast({
      title: 'Fresh seed planted',
      subtitle: 'Take it gently—your new garden starts at 0 XP.',
      tone: 'sage',
    });
  }, [showToast]);

  const handleToggleSound = useCallback(() => {
    setState((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  }, []);

  const handleDismissBloomModal = useCallback(() => {
    setBloomModalOpen(false);
    setState((prev) => ({
      ...prev,
      bloomModalDismissedForRun: true,
    }));
  }, []);

  const allDailyComplete = displayedQuests.length > 0 && completedTodayCount === displayedQuests.length;

  const navLinkClass = (view: AppView) =>
    `whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
      activeView === view
        ? 'text-[#2F2A38] font-semibold border-b-2 border-[#7B6AA6]'
        : 'text-[#5F576B] hover:text-[#2F2A38]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F3] text-[#2F2A38]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF8F3]/95 backdrop-blur-sm border-b border-[#EAE3EE]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveView('today');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-2xl font-semibold tracking-tight text-[#2F2A38] whitespace-nowrap shrink-0 cursor-pointer"
          >
            BedQuest
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
            <button type="button" onClick={() => setActiveView('today')} className={navLinkClass('today')}>
              Today
            </button>
            <button type="button" onClick={() => setActiveView('journal')} className={navLinkClass('journal')}>
              Journal
            </button>
            <button type="button" onClick={() => setActiveView('reader')} className={navLinkClass('reader')}>
              Reader
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={state.soundEnabled ? 'Mute sound chimes' : 'Enable sound chimes'}
              className="inline-flex items-center gap-1.5 text-[#5F576B] hover:text-[#2F2A38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {state.soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{state.soundEnabled ? 'Sound on' : 'Muted'}</span>
            </button>
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={state.soundEnabled ? 'Mute sound chimes' : 'Enable sound chimes'}
              className="md:hidden inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#EFEBF6] transition-colors cursor-pointer"
            >
              {state.soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Quest
            </button>
          </div>
        </div>
      </header>

      {/* Mobile View Switcher (keeps sticky header compact under 15% mobile height) */}
      <div className="md:hidden border-b border-[#EAE3EE] bg-[#F7F2E9]/70 px-5 py-2">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EFEBF6]" role="tablist" aria-label="Views">
          {(['today', 'journal', 'reader'] as AppView[]).map((view) => {
            const active = activeView === view;
            const label = view === 'today' ? 'Today' : view === 'journal' ? 'Journal' : 'Reader';
            return (
              <button
                key={view}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveView(view)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-white text-[#2F2A38] shadow-xs' : 'text-[#5F576B]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {activeView === 'today' && (
          <>
            {/* Intro Heading Row */}
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#2F2A38] [text-wrap:balance]">
                  Rest your body, grow your progress.
                </h1>
                <p className="mt-2 text-sm sm:text-base text-[#5F576B]">
                  {readableDate}
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="font-mono-nums">
                    {completedTodayCount} of {displayedQuests.length}
                  </span>{' '}
                  quests completed today
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-[#5F576B]">
                <span className="font-mono-nums">{journalEntries.length} journal entries</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">{savedSubstacks.length} Substacks</span>
              </div>
            </div>

            {/* 2-Column Balanced Cozy Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Dominant Focal Anchor: Plant & XP Progress */}
              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <PlantStageCard
                  totalXp={state.totalXp}
                  stage={currentStageDef}
                  gardensBloomed={state.gardensBloomed}
                  justLeveledKey={justLeveledKey}
                  onRestart={handleRestartGame}
                  onOpenBloomModal={() => setBloomModalOpen(true)}
                />
              </div>

              {/* Right Column: Daily Quests & Growth Stages */}
              <div className="lg:col-span-7 space-y-10">
                <section id="daily-quests" aria-labelledby="daily-quests-heading" className="scroll-mt-24">
                  <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
                    <h2
                      id="daily-quests-heading"
                      className="font-display text-xl sm:text-2xl font-semibold text-[#2F2A38]"
                    >
                      Today’s quests
                    </h2>
                    <div className="flex items-center gap-4 text-xs text-[#5F576B]">
                      {state.skippedQuestIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleRestoreSkipped}
                          className="inline-flex items-center gap-1 font-medium text-[#63528C] hover:text-[#493A6E] underline decoration-[#C5B6E2] underline-offset-2 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Restore skipped ({state.skippedQuestIds.length})
                        </button>
                      )}
                      <span>Each quest awards XP once per day</span>
                    </div>
                  </div>

                  {displayedQuests.length > 0 ? (
                    <div className="space-y-3.5">
                      {displayedQuests.map((quest) => (
                        <QuestCard
                          key={quest.id}
                          quest={quest}
                          completed={state.completedQuestIds.includes(quest.id)}
                          inAppAction={getInAppActionForQuest(quest)}
                          onOpenInApp={handleOpenInAppForQuest}
                          onComplete={handleCompleteQuest}
                          onSkip={handleSkipQuest}
                          onDeleteCustom={handleDeleteCustomQuest}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[#E6DFEC] bg-white p-8 text-center">
                      <p className="font-display text-lg font-medium text-[#2F2A38]">
                        Taking a quiet day off
                      </p>
                      <p className="mt-1.5 text-sm text-[#5F576B]">
                        You skipped today’s quests—and rest is completely valid. Restore them anytime or add a small custom quest.
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleRestoreSkipped}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EFEBF6] text-[#4E3F73] text-sm font-semibold hover:bg-[#E4DCF1] transition-colors cursor-pointer"
                        >
                          Restore quests
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomModalOpen(true)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] transition-colors cursor-pointer"
                        >
                          Add custom quest
                        </button>
                      </div>
                    </div>
                  )}

                  {allDailyComplete && (
                    <div className="mt-5 rounded-2xl bg-[#E8EFEA] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#354E3B]">
                          All of today’s quests are complete
                        </p>
                        <p className="text-xs text-[#4D6653] mt-0.5">
                          Fresh quests arrive tomorrow—or keep unwinding in your Journal or Substack Reader.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('reader')}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-white text-[#3F5C46] text-xs font-semibold hover:bg-[#F5F8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Reader
                      </button>
                    </div>
                  )}
                </section>

                {/* Full 4-Stage Visual Progression Guide */}
                <GrowthGuide currentStage={state.plantStage} totalXp={state.totalXp} />
              </div>
            </div>
          </>
        )}

        {activeView === 'journal' && (
          <JournalView
            entries={journalEntries}
            activeJournalQuest={activeJournalQuest}
            activePlanQuest={activePlanQuest}
            completedQuestIds={state.completedQuestIds}
            initialPromptKind={journalPromptKind}
            onClearInitialPrompt={() => setJournalPromptKind(null)}
            onSaveEntry={handleSaveJournalEntry}
            onDeleteEntry={handleDeleteJournalEntry}
          />
        )}

        {activeView === 'reader' && (
          <SubstackReaderView
            savedSubstacks={savedSubstacks}
            bookmarkedArticles={bookmarkedArticles}
            readerFontSize={readerFontSize}
            activeReadQuest={activeReadQuest}
            activeConceptQuest={activeConceptQuest}
            completedQuestIds={state.completedQuestIds}
            onAddSubstack={handleAddSubstack}
            onRemoveSubstack={handleRemoveSubstack}
            onToggleBookmark={handleToggleBookmark}
            onChangeFontSize={setReaderFontSize}
            onCompleteQuestFromReader={handleCompleteQuestFromReader}
          />
        )}
      </main>

      {/* Calm Minimal Footer */}
      <footer className="mt-12 border-t border-[#EAE3EE] bg-[#F7F2E9]/60">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5F576B]">
          <p>BedQuest · Plant, quests, and journal saved locally in your browser</p>
          <p>Current stage: <span className="text-[#2F2A38] font-medium">{currentStageDef.shortLabel}</span> · <span className="font-mono-nums">{state.totalXp} XP</span></p>
        </div>
      </footer>

      {/* Accessible Non-Blocking Toast Feedback */}
      <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-0 bottom-6 z-40">
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-auto fixed left-1/2 bottom-6 -translate-x-1/2 max-w-[90vw] sm:max-w-md rounded-2xl px-5 py-3.5 shadow-[0_12px_36px_rgba(47,42,56,0.14)] border animate-toast-in text-center ${
              toast.tone === 'blush'
                ? 'bg-[#FDF4F7] border-[#E8C5D0] text-[#5B2E3D]'
                : toast.tone === 'lavender'
                ? 'bg-[#F5F2FA] border-[#D5C9EB] text-[#42345E]'
                : 'bg-[#F1F6F2] border-[#C8DACB] text-[#2F4735]'
            }`}
          >
            <p className="text-sm font-semibold leading-snug">{toast.title}</p>
            {toast.subtitle && (
              <p className="mt-0.5 text-xs opacity-85">{toast.subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* Add Custom Quest Modal */}
      <CustomQuestModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onAdd={handleAddCustomQuest}
      />

      {/* Blooming Flower Celebration Modal */}
      <BloomModal
        isOpen={bloomModalOpen}
        totalXp={state.totalXp}
        totalQuestsCompleted={state.totalQuestsCompleted}
        gardensBloomed={state.gardensBloomed}
        onDismiss={handleDismissBloomModal}
        onRestart={handleRestartGame}
      />
    </div>
  );
}
