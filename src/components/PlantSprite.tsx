import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { StageDefinition } from '../data/quests';

interface PlantSpriteProps {
  stage: StageDefinition;
  className?: string;
  animateFloat?: boolean;
}

export function PlantSprite({ stage, className = '', animateFloat = false }: PlantSpriteProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl bg-[#F3ECE0] text-[#5A7A62] ${className}`}
        role="img"
        aria-label={stage.imageAlt}
      >
        <Sprout className="w-16 h-16 stroke-[1.5]" />
        <span className="mt-2 text-xs font-medium text-[#5F576B]">{stage.shortLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={stage.imageSrc}
      alt={stage.imageAlt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`pixel-art select-none object-contain mix-blend-multiply ${
        animateFloat ? 'animate-gentle-float' : ''
      } ${className}`}
    />
  );
}
