import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { PLANT_STAGES } from '../data/quests';
import { PlantSprite } from './PlantSprite';

interface BloomModalProps {
  isOpen: boolean;
  totalXp: number;
  totalQuestsCompleted: number;
  gardensBloomed: number;
  onDismiss: () => void;
  onRestart: () => void;
}

export function BloomModal({
  isOpen,
  totalXp,
  totalQuestsCompleted,
  gardensBloomed,
  onDismiss,
  onRestart,
}: BloomModalProps) {
  const flowerStage = PLANT_STAGES[3];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F2A38]/40 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bloom-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-[#E6DFEC] p-7 sm:p-8 text-center shadow-[0_20px_60px_rgba(47,42,56,0.18)] animate-gentle-pop overflow-hidden">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close bloom celebration"
          className="absolute top-4 right-4 inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F7E8EC] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="relative mx-auto w-48 h-48 rounded-2xl bg-gradient-to-b from-[#F9EFF2] to-[#FAF6EF] flex items-center justify-center overflow-hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-6 w-2.5 h-2 rounded-[2px] bg-[#E3B4C2] animate-petal-drift"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-8 w-2.5 h-2 rounded-[2px] bg-[#C5B6E2] animate-petal-drift"
            style={{ animationDelay: '1.2s' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-8 right-12 w-2 h-2 rounded-[2px] bg-[#D48CA0] animate-petal-drift"
            style={{ animationDelay: '2.1s' }}
          />
          <PlantSprite stage={flowerStage} animateFloat className="w-40 h-40 relative z-10" />
        </div>

        <h2
          id="bloom-modal-title"
          className="mt-6 font-display text-3xl font-semibold text-[#2F2A38] tracking-tight"
        >
          Your flower bloomed
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#5F576B] max-w-xs mx-auto">
          Rest your body, grow your progress. Every small activity you chose helped bring this bloom to life.
        </p>

        <div className="mt-5 flex items-center justify-center gap-3 text-xs font-mono-nums text-[#5F576B]">
          <span>{totalXp} XP earned</span>
          <span aria-hidden="true">·</span>
          <span>{totalQuestsCompleted} quests done</span>
          {gardensBloomed > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bloom #{gardensBloomed}</span>
            </>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Start a New Plant
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F7F2E9] transition-colors cursor-pointer"
          >
            Keep admiring my flower
          </button>
        </div>
      </div>
    </div>
  );
}
