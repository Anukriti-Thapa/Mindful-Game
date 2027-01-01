import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, PenLine, Plus, Trash2 } from 'lucide-react';
import { Quest } from '../data/quests';
import {
  JOURNAL_PROMPTS,
  JournalEntry,
  JournalMood,
  MOOD_OPTIONS,
  createJournalEntryId,
  formatEntryDate,
  getTodayKey,
} from '../utils/library';

interface JournalViewProps {
  entries: JournalEntry[];
  activeJournalQuest: Quest | null;
  activePlanQuest: Quest | null;
  completedQuestIds: string[];
  initialPromptKind?: 'journal' | 'plan' | null;
  onClearInitialPrompt?: () => void;
  onSaveEntry: (entry: JournalEntry, linkedQuest: Quest | null) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function JournalView({
  entries,
  activeJournalQuest,
  activePlanQuest,
  completedQuestIds,
  initialPromptKind,
  onClearInitialPrompt,
  onSaveEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<JournalMood | null>(null);
  const [targetQuestKind, setTargetQuestKind] = useState<'journal' | 'plan'>('journal');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [justSavedNote, setJustSavedNote] = useState('');

  useEffect(() => {
    if (!initialPromptKind) return;
    if (initialPromptKind === 'plan') {
      setEditingId(null);
      setTitle('One gentle plan for tomorrow');
      setContent('Tomorrow, one small thing I would like to do is ');
      setMood(null);
      setTargetQuestKind('plan');
    } else {
      setEditingId(null);
      setTargetQuestKind('journal');
    }
    onClearInitialPrompt?.();
  }, [initialPromptKind, onClearInitialPrompt]);

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [content]);

  const journalQuestDone = activeJournalQuest
    ? completedQuestIds.includes(activeJournalQuest.id)
    : false;
  const planQuestDone = activePlanQuest
    ? completedQuestIds.includes(activePlanQuest.id)
    : false;

  const rewardQuestCandidate = useMemo<Quest | null>(() => {
    if (editingId) return null;
    if (targetQuestKind === 'plan' && activePlanQuest && !planQuestDone) {
      return activePlanQuest;
    }
    if (activeJournalQuest && !journalQuestDone) {
      return activeJournalQuest;
    }
    if (activePlanQuest && !planQuestDone) {
      return activePlanQuest;
    }
    return null;
  }, [editingId, targetQuestKind, activeJournalQuest, journalQuestDone, activePlanQuest, planQuestDone]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setMood(null);
    setError('');
    setTargetQuestKind('journal');
  };

  const handleLoadEntry = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood);
    setError('');
    setJustSavedNote('');
    setConfirmDeleteId(null);
  };

  const handleApplyPrompt = (prompt: (typeof JOURNAL_PROMPTS)[number]) => {
    setEditingId(null);
    setTitle(prompt.title);
    setContent(prompt.starter);
    setTargetQuestKind(prompt.questId === 'plan-tomorrow' ? 'plan' : 'journal');
    setError('');
    setJustSavedNote('');
  };

  const handleSave = () => {
    const trimmedContent = content.trim();
    if (!trimmedContent) {
      setError('Write even a single sentence before saving your entry.');
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = editingId ? entries.find((e) => e.id === editingId) : undefined;
    const saved: JournalEntry = {
      id: existing ? existing.id : createJournalEntryId(),
      title: title.trim() || formatEntryDate(existing?.dateKey ?? getTodayKey()),
      content: trimmedContent,
      mood,
      dateKey: existing ? existing.dateKey : getTodayKey(),
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso,
    };

    onSaveEntry(saved, rewardQuestCandidate);
    setJustSavedNote(
      rewardQuestCandidate
        ? `Saved to your journal · +${rewardQuestCandidate.xpReward} XP`
        : 'Saved privately in your browser',
    );
    window.setTimeout(() => setJustSavedNote(''), 3200);

    if (!editingId) {
      setTitle('');
      setContent('');
      setMood(null);
      setTargetQuestKind('journal');
    } else {
      setEditingId(null);
      setTitle('');
      setContent('');
      setMood(null);
    }
    setError('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Warm Paper Writing Desk */}
      <section
        aria-label="Journal writing desk"
        className="lg:col-span-7 rounded-3xl bg-white border border-[#E6DFEC] p-6 sm:p-8 shadow-[0_8px_30px_rgba(47,42,56,0.04)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#2F2A38]">
              {editingId ? 'Edit journal entry' : 'Quiet journal'}
            </h2>
            <p className="mt-1 text-sm text-[#5F576B]">
              Write privately right here. Entries stay on your device.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetComposer}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#63528C] hover:bg-[#EFEBF6] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New entry
            </button>
          )}
        </div>

        {/* Gentle Prompt Starters */}
        {!editingId && (
          <div className="mt-5 flex flex-wrap gap-2">
            {JOURNAL_PROMPTS.map((prompt) => (
              <button
                key={prompt.label}
                type="button"
                onClick={() => handleApplyPrompt(prompt)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FAF6EF] border border-[#E8E1D6] text-xs font-medium text-[#4E455C] hover:bg-[#EFEBF6] hover:border-[#D5C9EB] transition-colors cursor-pointer"
              >
                {prompt.label}
              </button>
            ))}
          </div>
        )}

        {/* Title & Textarea */}
        <div className="mt-5 space-y-4">
          <input
            type="text"
            value={title}
            maxLength={90}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Entry title (optional)"
            aria-label="Journal entry title"
            className="w-full px-1 py-2 bg-transparent border-b border-[#EAE3EE] font-display text-xl font-medium text-[#2F2A38] placeholder:text-[#9A91A6] focus:outline-none focus:border-[#7B6AA6]"
          />

          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            rows={9}
            placeholder="Start with a couple of honest sentences. Nothing has to be polished..."
            aria-label="Journal entry body"
            className="w-full rounded-2xl bg-[#FAF6EF] border border-[#E8E1D6] p-4 sm:p-5 text-[15px] leading-relaxed text-[#2F2A38] placeholder:text-[#8E859A] focus:outline-none focus:ring-2 focus:ring-[#7B6AA6] focus:border-transparent resize-y"
          />

          {error && <p className="text-xs font-medium text-[#9F4E68]">{error}</p>}
        </div>

        {/* Gentle Mood Selector */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#5F576B] mr-1">Mood:</span>
            {MOOD_OPTIONS.map((option) => {
              const active = mood === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMood(active ? null : option.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7B6AA6] text-white'
                      : 'bg-[#F4F0F8] text-[#4E455C] hover:bg-[#E7E0F2]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-mono-nums text-[#5F576B] whitespace-nowrap">
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
        </div>

        {/* Save Bar */}
        <div className="mt-6 pt-5 border-t border-[#EFEAF3] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#5F576B]">
            {justSavedNote ? (
              <span className="inline-flex items-center gap-1.5 text-[#3F5C46] font-medium">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {justSavedNote}
              </span>
            ) : rewardQuestCandidate ? (
              <span>
                Saving completes <span className="text-[#2F2A38] font-medium">{rewardQuestCandidate.title}</span>{' '}
                <span className="font-mono-nums text-[#63528C] font-medium">+{rewardQuestCandidate.xpReward} XP</span>
              </span>
            ) : (
              <span>Your journal stays warm and saved locally</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenLine className="w-4 h-4" aria-hidden="true" />
            {editingId
              ? 'Save Changes'
              : rewardQuestCandidate
              ? `Save & Earn +${rewardQuestCandidate.xpReward} XP`
              : 'Save Entry'}
          </button>
        </div>
      </section>

      {/* Right: Saved Entries Shelf */}
      <aside aria-label="Past journal entries" className="lg:col-span-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#2F2A38]">
            Your entries
          </h3>
          <span className="text-xs font-mono-nums text-[#5F576B]">
            {entries.length} saved
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-[#E6DFEC] bg-white p-7 text-center">
            <BookOpen className="w-7 h-7 mx-auto text-[#9B8FC0] stroke-[1.5]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#2F2A38]">
              Your pages are open
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5F576B]">
              Write a few quiet sentences on the left and save them here whenever you like.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const isSelected = editingId === entry.id;
              return (
                <article
                  key={entry.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'bg-[#F5F2FA] border-[#C5B6E2]'
                      : 'bg-white border-[#E6DFEC] hover:border-[#D5CCE0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleLoadEntry(entry)}
                      className="text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none"
                    >
                      <h4 className="text-sm font-semibold text-[#2F2A38] truncate">
                        {entry.title}
                      </h4>
                      <p className="mt-0.5 text-xs text-[#5F576B]">
                        <span className="font-mono-nums">{formatEntryDate(entry.dateKey)}</span>
                        {entry.mood && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="capitalize">{entry.mood}</span>
                          </>
                        )}
                      </p>
                    </button>

                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEntry(entry.id);
                            if (editingId === entry.id) resetComposer();
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[32px] px-2.5 rounded-lg bg-[#9F4E68] text-white text-xs font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[32px] px-2 rounded-lg text-[#5F576B] hover:bg-[#EFEBF6] text-xs cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete journal entry ${entry.title}`}
                        className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-xl text-[#8A8196] hover:text-[#9F4E68] hover:bg-[#F7E8EC] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <p
                    onClick={() => handleLoadEntry(entry)}
                    className="mt-2 text-sm leading-relaxed text-[#5F576B] line-clamp-3 cursor-pointer"
                  >
                    {entry.content}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
