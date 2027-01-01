import { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  BLOOM_XP,
  PlantStage,
  StageDefinition,
  getNextStageInfo,
} from '../data/quests';
import { PlantSprite } from './PlantSprite';

interface PlantStageCardProps {
  totalXp: number;
  stage: StageDefinition;
  gardensBloomed: number;
  justLeveledKey: number;
  onRestart: () => void;
  onOpenBloomModal: () => void;
}

const PETAL_POSITIONS: { left: string; top: string; delay: string; color: string }[] = [
  { left: '16%', top: '12%', delay: '0s', color: '#E3B4C2' },
  { left: '78%', top: '10%', delay: '1.1s', color: '#C5B6E2' },
  { left: '24%', top: '26%', delay: '2.3s', color: '#F2DCE3' },
  { left: '72%', top: '28%', delay: '3.2s', color: '#D48CA0' },
  { left: '48%', top: '8%', delay: '1.8s', color: '#B4A2D6' },
];

export function PlantStageCard({
  totalXp,
  stage,
  gardensBloomed,
  justLeveledKey,
  onRestart,
  onOpenBloomModal,
}: PlantStageCardProps) {
  const [confirmingRestart, setConfirmingRestart] = useState(false);

  const clampedProgress = Math.min(100, (totalXp / BLOOM_XP) * 100);
  const nextStage = getNextStageInfo(totalXp);
  const isBloomed = stage.id === 'flower' || totalXp >= BLOOM_XP;

  const progressBarColor = (s: PlantStage) => {
    if (s === 'flower') return 'bg-[#C97C94]';
    if (s === 'plant') return 'bg-[#5A7A62]';
    if (s === 'sprout') return 'bg-[#6F8F76]';
    return 'bg-[#7B6AA6]';
  };

  return (
    <section
      aria-label="Your plant progress"
      className="rounded-3xl bg-white p-6 sm:p-7 shadow-[0_8px_30px_rgba(47,42,56,0.05)] border border-[#E6DFEC]"
    >
      {/* Top quiet metadata row — zero pills */}
      <div className="flex items-center justify-between gap-4 text-xs text-[#5F576B]">
        <span>
          Stage <span className="text-[#2F2A38] font-medium">{stage.shortLabel}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{stage.maxXpLabel}</span>
        </span>
        {gardensBloomed > 0 && (
          <span className="font-mono-nums">
            {gardensBloomed} {gardensBloomed === 1 ? 'bloom' : 'blooms'} grown
          </span>
        )}
      </div>

      {/* Serene Cream Plant Alcove */}
      <div
        className={`relative mt-4 flex items-center justify-center rounded-2xl overflow-hidden aspect-square max-h-[320px] w-full mx-auto transition-colors duration-500 ${
          isBloomed
            ? 'bg-gradient-to-b from-[#F9EFF2] via-[#FAF6EF] to-[#F4EDE1]'
            : 'bg-[#FAF6EF]'
        }`}
      >
        {/* Subtle floating pixel petals once bloomed */}
        {isBloomed &&
          PETAL_POSITIONS.map((petal, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="pointer-events-none absolute w-2.5 h-2 rounded-[2px] animate-petal-drift"
              style={{
                left: petal.left,
                top: petal.top,
                animationDelay: petal.delay,
                backgroundColor: petal.color,
              }}
            />
          ))}

        {/* Soft soil shadow under the pot */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 w-36 h-4 rounded-full bg-[#2F2A38]/6 blur-[6px]"
        />

        <div key={justLeveledKey} className="animate-gentle-pop relative z-10 w-[78%] h-[78%] flex items-center justify-center">
          <PlantSprite stage={stage} animateFloat className="w-full h-full" />
        </div>
      </div>

      {/* Stage Heading & Encouraging Copy */}
      <div className="mt-6 text-center">
        <h2 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#2F2A38] leading-tight">
          {stage.label}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5F576B] max-w-xs mx-auto">
          {stage.message}
        </p>
      </div>

      {/* XP Meter & Milestone Bar */}
      <div className="mt-6 pt-5 border-t border-[#EFEAF3]">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono-nums text-2xl font-medium text-[#2F2A38]">
              {totalXp}
            </span>
            <span className="font-mono-nums text-sm text-[#5F576B]">
              / {BLOOM_XP} XP
            </span>
          </div>
          <span className="text-xs text-[#5F576B] whitespace-nowrap">
            {nextStage ? (
              <>
                <span className="font-mono-nums font-medium text-[#2F2A38]">{nextStage.remaining} XP</span> to {nextStage.label}
              </>
            ) : (
              'Fully bloomed'
            )}
          </span>
        </div>

        {/* Accessible progress bar with milestone notches at 30% and 60% */}
        <div
          className="relative mt-3 h-3.5 w-full rounded-full bg-[#EFEBF6] overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.min(totalXp, BLOOM_XP)}
          aria-valuemin={0}
          aria-valuemax={BLOOM_XP}
          aria-label={`Plant growth progress: ${totalXp} out of ${BLOOM_XP} XP`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${progressBarColor(stage.id)}`}
            style={{ width: `${clampedProgress}%` }}
          />
          {/* Subtle vertical tick marks for Sprout (30) and Plant (60) */}
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[30%] w-[2px] bg-white/75"
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[60%] w-[2px] bg-white/75"
          />
        </div>

        {/* Clean unboxed stage ticks */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono-nums text-[#5F576B]">
          <span className={stage.id === 'seed' ? 'text-[#2F2A38] font-medium' : ''}>Seed 0</span>
          <span className={stage.id === 'sprout' ? 'text-[#2F2A38] font-medium' : ''}>Sprout 30</span>
          <span className={stage.id === 'plant' ? 'text-[#2F2A38] font-medium' : ''}>Plant 60</span>
          <span className={stage.id === 'flower' ? 'text-[#9F4E68] font-medium' : ''}>Flower 100</span>
        </div>
      </div>

      {/* Bloom Callout & Primary Actions */}
      {isBloomed ? (
        <div className="mt-5 rounded-2xl bg-[#F7E8EC] p-4 flex flex-col gap-3">
          <p className="text-sm text-[#4F2D38] leading-snug text-center">
            Your flower bloomed. Rest with it as long as you like, or plant a new seed whenever you feel ready.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Start a New Plant
            </button>
            <button
              type="button"
              onClick={onOpenBloomModal}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl text-[#6A3848] hover:bg-white/60 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97C94] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              View Bloom
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-center">
          {confirmingRestart ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#5F576B]">
              <span>Reset to a fresh seed?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmingRestart(false);
                  onRestart();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#9F4E68] text-white font-medium hover:bg-[#873F56] transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmingRestart(false)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#EFEBF6] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingRestart(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6AA6] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restart plant
            </button>
          )}
        </div>
      )}
    </section>
  );
}
