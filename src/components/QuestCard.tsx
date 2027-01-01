import { useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronUp, PenLine, Trash2 } from 'lucide-react';
import { Quest } from '../data/quests';

interface QuestCardProps {
  quest: Quest;
  completed: boolean;
  inAppAction?: { label: string; kind: 'journal' | 'reader' };
  onOpenInApp?: (quest: Quest) => void;
  onComplete: (quest: Quest) => void;
  onSkip?: (questId: string) => void;
  onDeleteCustom?: (questId: string) => void;
}

export function QuestCard({
  quest,
  completed,
  inAppAction,
  onOpenInApp,
  onComplete,
  onSkip,
  onDeleteCustom,
}: QuestCardProps) {
  const [companionOpen, setCompanionOpen] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  return (
    <article
      className={`rounded-2xl border p-5 transition-all duration-200 ${
        completed
          ? 'bg-[#F4F7F4] border-[#DCE5DD]'
          : 'bg-white border-[#E6DFEC] shadow-[0_2px_12px_rgba(47,42,56,0.03)] hover:border-[#D5CCE0]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3
              className={`text-base font-semibold leading-snug ${
                completed ? 'text-[#4E6453] line-through decoration-[#8AA38F]' : 'text-[#2F2A38]'
              }`}
            >
              {quest.title}
            </h3>
          </div>

          {quest.description && (
            <p className={`mt-1 text-sm leading-relaxed ${completed ? 'text-[#627566]' : 'text-[#5F576B]'}`}>
              {quest.description}
            </p>
          )}

          {/* Clean unboxed metadata row — no static pills */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5F576B]">
            <span className="font-mono-nums">{quest.durationMinutes} min</span>
            <span aria-hidden="true">·</span>
            <span className={`font-mono-nums font-medium ${completed ? 'text-[#4A6B54]' : 'text-[#63528C]'}`}>
              +{quest.xpReward} XP
            </span>
            {quest.isCustom && (
              <>
                <span aria-hidden="true">·</span>
                <span>Custom</span>
              </>
            )}
            {inAppAction && !completed && onOpenInApp && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenInApp(quest)}
                  className="inline-flex items-center gap-1 font-semibold text-[#5A7A62] hover:text-[#3D5944] underline decoration-[#B8CBBF] underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] rounded cursor-pointer"
                >
                  {inAppAction.kind === 'journal' ? (
                    <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {inAppAction.label}
                </button>
              </>
            )}
            {quest.companion && !completed && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setCompanionOpen((prev) => !prev)}
                  aria-expanded={companionOpen}
                  className="inline-flex items-center gap-1 font-medium text-[#63528C] hover:text-[#493A6E] underline decoration-[#C5B6E2] underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6AA6] rounded cursor-pointer"
                >
                  {quest.companion.label}
                  {companionOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0 sm:pt-0.5">
          {!completed && quest.isCustom && onDeleteCustom && (
            <button
              type="button"
              onClick={() => onDeleteCustom(quest.id)}
              aria-label={`Remove custom quest ${quest.title}`}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-[#5F576B] hover:text-[#9F4E68] hover:bg-[#F7E8EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97C94] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          {!completed && !quest.isCustom && onSkip && (
            <button
              type="button"
              onClick={() => onSkip(quest.id)}
              className="inline-flex items-center justify-center min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6AA6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Skip
            </button>
          )}

          {completed ? (
            <div
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#E4ECE5] text-[#3F5C46] text-sm font-semibold whitespace-nowrap shrink-0 select-none"
              aria-label={`${quest.title} completed`}
            >
              <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              Completed
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(quest)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Complete
            </button>
          )}
        </div>
      </div>

      {/* Optional Gentle Activity Companion Drawer */}
      {quest.companion && companionOpen && !completed && (
        <div className="mt-4 pt-4 border-t border-[#EFEAF3]">
          {quest.companion.kind === 'breathe' ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl bg-[#F4EFF8] p-4">
              <div className="relative flex items-center justify-center w-16 h-16 shrink-0">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#C8B9E6]/60 animate-breathe"
                />
                <span
                  aria-hidden="true"
                  className="relative w-6 h-6 rounded-full bg-[#7B6AA6]"
                />
              </div>
              <p className="text-sm text-[#3F3552] leading-relaxed text-center sm:text-left">
                {quest.companion.prompt}
              </p>
            </div>
          ) : (
            <div className="rounded-xl bg-[#FAF6EF] p-4">
              <p className="text-sm font-medium text-[#2F2A38] leading-relaxed">
                {quest.companion.prompt}
              </p>
              {quest.companion.kind === 'riddle' ? (
                <div className="mt-3">
                  {showAnswer ? (
                    <p className="text-sm text-[#45624C] font-medium">
                      Answer: {quest.companion.detail}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAnswer(true)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#E6DFEC] text-xs font-medium text-[#63528C] hover:bg-[#EFEBF6] transition-colors cursor-pointer"
                    >
                      Reveal answer
                    </button>
                  )}
                </div>
              ) : (
                quest.companion.detail && (
                  <p className="mt-1.5 text-sm text-[#5F576B] leading-relaxed">
                    {quest.companion.detail}
                  </p>
                )
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
