import { PLANT_STAGES, PlantStage } from '../data/quests';
import { PlantSprite } from './PlantSprite';

interface GrowthGuideProps {
  currentStage: PlantStage;
  totalXp: number;
}

export function GrowthGuide({ currentStage, totalXp }: GrowthGuideProps) {
  const currentIndex = PLANT_STAGES.findIndex((s) => s.id === currentStage);

  return (
    <section id="growth-stages" aria-labelledby="growth-stages-heading" className="pt-2 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 id="growth-stages-heading" className="font-display text-xl sm:text-2xl font-semibold text-[#2F2A38]">
          Growth stages
        </h2>
        <span className="text-xs text-[#5F576B]">
          Missing a day never lowers your XP
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {PLANT_STAGES.map((stage, idx) => {
          const isCurrent = stage.id === currentStage;
          const isUnlocked = totalXp >= stage.minXp || idx <= currentIndex;

          return (
            <div
              key={stage.id}
              className={`rounded-2xl p-4 text-center border transition-colors ${
                isCurrent
                  ? 'bg-white border-[#C8B9E6] shadow-[0_4px_16px_rgba(123,106,166,0.08)]'
                  : isUnlocked
                  ? 'bg-[#FAF6EF] border-[#E8E1D6]'
                  : 'bg-[#F6F3EE] border-transparent opacity-75'
              }`}
            >
              <div className="mx-auto w-20 h-20 flex items-center justify-center rounded-xl bg-[#FAF6EF]">
                <PlantSprite
                  stage={stage}
                  className={`w-16 h-16 ${isUnlocked ? '' : 'grayscale-[0.4] opacity-70'}`}
                />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-[#2F2A38]">
                {stage.shortLabel}
              </p>
              <p className="mt-0.5 text-xs font-mono-nums text-[#5F576B]">
                {stage.maxXpLabel}
              </p>
              {isCurrent && (
                <p className="mt-1 text-[11px] font-medium text-[#63528C]">
                  Current stage
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
