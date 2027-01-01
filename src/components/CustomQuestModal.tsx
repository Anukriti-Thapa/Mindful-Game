import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DURATION_OPTIONS,
  PREDEFINED_XP_OPTIONS,
  PredefinedXpReward,
} from '../data/quests';

interface CustomQuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (payload: {
    title: string;
    description: string;
    durationMinutes: number;
    xpReward: PredefinedXpReward;
  }) => void;
}

export function CustomQuestModal({ isOpen, onClose, onAdd }: CustomQuestModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [xpReward, setXpReward] = useState<PredefinedXpReward>(10);
  const [durationMinutes, setDurationMinutes] = useState<number>(5);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setXpReward(10);
      setDurationMinutes(5);
      setError('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError('Please enter a short activity name.');
      return;
    }
    onAdd({
      title: cleanedTitle,
      description: description.trim() || 'A gentle personal activity at your own pace.',
      durationMinutes,
      xpReward,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F2A38]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-quest-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E6DFEC] p-6 sm:p-7 shadow-[0_18px_50px_rgba(47,42,56,0.16)] animate-gentle-pop">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="custom-quest-title" className="font-display text-2xl font-semibold text-[#2F2A38]">
              Add a custom quest
            </h2>
            <p className="mt-1 text-sm text-[#5F576B]">
              Create a small activity that feels gentle and doable today.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B6AA6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="quest-title-input" className="block text-sm font-medium text-[#2F2A38]">
              Activity title
            </label>
            <input
              ref={inputRef}
              id="quest-title-input"
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Drink a warm cup of herbal tea"
              className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D9EC] text-sm text-[#2F2A38] placeholder:text-[#8A8196] focus:outline-none focus:ring-2 focus:ring-[#7B6AA6] focus:border-transparent"
            />
            {error && <p className="mt-1.5 text-xs font-medium text-[#9F4E68]">{error}</p>}
          </div>

          <div>
            <label htmlFor="quest-desc-input" className="block text-sm font-medium text-[#2F2A38]">
              Short note <span className="font-normal text-[#5F576B]">(optional)</span>
            </label>
            <input
              id="quest-desc-input"
              type="text"
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enjoy the warmth without checking notifications"
              className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EF] border border-[#E2D9EC] text-sm text-[#2F2A38] placeholder:text-[#8A8196] focus:outline-none focus:ring-2 focus:ring-[#7B6AA6] focus:border-transparent"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#2F2A38]">
              Estimated duration
            </span>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {DURATION_OPTIONS.map((mins) => {
                const active = durationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`min-h-[42px] rounded-xl text-xs font-mono-nums font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7B6AA6] text-white'
                        : 'bg-[#F4F0F8] text-[#4E455C] hover:bg-[#E9E2F3]'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#2F2A38]">
              Predefined XP reward
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {PREDEFINED_XP_OPTIONS.map((xp) => {
                const active = xpReward === xp;
                return (
                  <button
                    key={xp}
                    type="button"
                    onClick={() => setXpReward(xp)}
                    className={`min-h-[44px] rounded-xl text-sm font-mono-nums font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#5A7A62] text-white'
                        : 'bg-[#EDF3EE] text-[#415C47] hover:bg-[#DFE9E1]'
                    }`}
                  >
                    +{xp} XP
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium text-[#5F576B] hover:text-[#2F2A38] hover:bg-[#F4F0F8] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5A7A62] text-white text-sm font-semibold hover:bg-[#45624C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A7A62] focus-visible:ring-offset-2 transition-colors cursor-pointer"
            >
              Add Quest
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
