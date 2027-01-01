export type PlantStage = 'seed' | 'sprout' | 'plant' | 'flower';

export interface QuestCompanion {
  kind: 'riddle' | 'word' | 'concept' | 'breathe';
  label: string;
  prompt: string;
  detail?: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  xpReward: number;
  isCustom?: boolean;
  companion?: QuestCompanion;
}

export interface CustomQuest {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  xpReward: PredefinedXpReward;
  createdAt: string;
}

export type PredefinedXpReward = 5 | 10 | 15 | 20;

export const PREDEFINED_XP_OPTIONS: PredefinedXpReward[] = [5, 10, 15, 20];
export const DURATION_OPTIONS = [2, 3, 5, 10, 15] as const;

export const BLOOM_XP = 100;
export const DAILY_QUEST_TARGET = 5;

export interface StageDefinition {
  id: PlantStage;
  label: string;
  shortLabel: string;
  minXp: number;
  maxXpLabel: string;
  message: string;
  imageSrc: string;
  imageAlt: string;
  accentHex: string;
}

export const PLANT_STAGES: StageDefinition[] = [
  {
    id: 'seed',
    label: 'Resting Seed',
    shortLabel: 'Seed',
    minXp: 0,
    maxXpLabel: '0–29 XP',
    message: 'Every garden begins quietly beneath the soil. Take it one gentle activity at a time.',
    imageSrc: '/src/assets/images/plant_stage_seed_1798799685835.jpg',
    imageAlt: 'Pixel art terracotta pot with a tiny resting seed in dark soil',
    accentHex: '#7B6AA6',
  },
  {
    id: 'sprout',
    label: 'Tender Sprout',
    shortLabel: 'Sprout',
    minXp: 30,
    maxXpLabel: '30–59 XP',
    message: 'Two small leaves have reached toward the light. Your quiet efforts are taking root.',
    imageSrc: '/src/assets/images/plant_stage_sprout_1798799687122.jpg',
    imageAlt: 'Pixel art terracotta pot with a tender two-leaf sage green sprout',
    accentHex: '#5A7A62',
  },
  {
    id: 'plant',
    label: 'Growing Plant',
    shortLabel: 'Plant',
    minXp: 60,
    maxXpLabel: '60–99 XP',
    message: 'Lush leaves and soft lavender buds are forming. Rest well—your bloom is close.',
    imageSrc: '/src/assets/images/plant_stage_plant_1798799687289.jpg',
    imageAlt: 'Pixel art terracotta pot with a leafy young plant and unopened lavender and pink buds',
    accentHex: '#5A7A62',
  },
  {
    id: 'flower',
    label: 'Blooming Flower',
    shortLabel: 'Flower',
    minXp: 100,
    maxXpLabel: '100+ XP',
    message: 'Your flower has bloomed in soft lavender and pink. You grew this gently, at your own pace.',
    imageSrc: '/src/assets/images/plant_stage_flower_1798799687094.jpg',
    imageAlt: 'Pixel art terracotta pot with fully blooming soft pink and lavender flowers',
    accentHex: '#D48CA0',
  },
];

export const STAGE_UP_MESSAGES: Record<PlantStage, string> = {
  seed: 'Your new seed is tucked into fresh soil.',
  sprout: 'Your seed sprouted! Welcome to the Sprout stage.',
  plant: 'Your sprout grew into a healthy young Plant!',
  flower: 'Your flower is blooming! You reached 100 XP.',
};

export const COMPLETION_MESSAGES: string[] = [
  'Lovely progress. Your plant soaked that up.',
  'Small steps count deeply. Nicely done.',
  'Gentle effort, real growth. Rest well.',
  'One quiet moment closer to bloom.',
  'Well cared for—both you and your plant.',
];

const DAILY_RIDDLES: { prompt: string; detail: string }[] = [
  {
    prompt: 'What has keys that open no locks, space without rooms, and lets you enter without going outside?',
    detail: 'A keyboard.',
  },
  {
    prompt: 'The more you take away from me, the bigger I become. What am I?',
    detail: 'A hole.',
  },
  {
    prompt: 'What has to be broken before you can truly use it?',
    detail: 'An egg.',
  },
  {
    prompt: 'I follow you all day long, yet vanish whenever the lights go out. What am I?',
    detail: 'Your shadow.',
  },
  {
    prompt: 'What goes up while rain comes down?',
    detail: 'An umbrella.',
  },
];

const DAILY_WORDS: { prompt: string; detail: string }[] = [
  {
    prompt: 'Apricity (n.)',
    detail: 'The warmth of the sun in winter—like soft daylight reaching across your blanket.',
  },
  {
    prompt: 'Sonder (n.)',
    detail: 'The quiet realization that every passerby is living a life as vivid and layered as your own.',
  },
  {
    prompt: 'Komorebi (n.)',
    detail: 'Sunlight gently filtering through the leaves of trees.',
  },
  {
    prompt: 'Eunoia (n.)',
    detail: 'A calm, well-minded goodwill toward yourself and others.',
  },
  {
    prompt: 'Vellichor (n.)',
    detail: 'The wistful, cozy feeling of browsing a quiet secondhand bookshop.',
  },
];

const DAILY_CONCEPTS: { prompt: string; detail: string }[] = [
  {
    prompt: 'The Spacing Effect',
    detail: 'Short, calm reviews spread across days stick in memory far better than one long marathon session.',
  },
  {
    prompt: 'Kintsugi',
    detail: 'A Japanese art of repairing broken pottery with gold lacquer, treating mending and rest as part of its beauty.',
  },
  {
    prompt: 'Ultradian Rhythms',
    detail: 'Human energy naturally ebbs and flows in roughly 90-minute waves, making regular rest biologically essential.',
  },
  {
    prompt: 'The Zeigarnik Effect',
    detail: 'Our minds hold lightly onto unfinished tasks; jotting one note down helps your brain let go and rest.',
  },
  {
    prompt: 'Biophilic Rest',
    detail: 'Even viewing plants, soft daylight, or nature textures for a few minutes measurably calms the nervous system.',
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function getDaySeed(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getCoreQuestsForDate(dateKey: string): Quest[] {
  const seed = getDaySeed(dateKey);
  const riddle = DAILY_RIDDLES[seed % DAILY_RIDDLES.length];
  const word = DAILY_WORDS[(seed + 1) % DAILY_WORDS.length];
  const concept = DAILY_CONCEPTS[(seed + 2) % DAILY_CONCEPTS.length];

  const allCore: Quest[] = [
    {
      id: 'read-two-pages',
      title: 'Read two pages',
      description: 'Read a couple of pages from a book, article, or story at your own pace.',
      durationMinutes: 5,
      xpReward: 10,
    },
    {
      id: 'learn-new-word',
      title: 'Learn a new word',
      description: 'Discover one cozy new word and notice how it feels to say.',
      durationMinutes: 2,
      xpReward: 5,
      companion: {
        kind: 'word',
        label: 'See word',
        prompt: word.prompt,
        detail: word.detail,
      },
    },
    {
      id: 'solve-riddle',
      title: 'Solve a riddle',
      description: 'Give your mind a light, playful nudge with today’s short riddle.',
      durationMinutes: 3,
      xpReward: 10,
      companion: {
        kind: 'riddle',
        label: 'Open riddle',
        prompt: riddle.prompt,
        detail: riddle.detail,
      },
    },
    {
      id: 'write-journal-entry',
      title: 'Write a journal entry',
      description: 'Jot down two or three honest sentences about how today feels.',
      durationMinutes: 5,
      xpReward: 15,
    },
    {
      id: 'plan-tomorrow',
      title: 'Plan tomorrow',
      description: 'Pick one gentle thing you look forward to or want to handle tomorrow.',
      durationMinutes: 3,
      xpReward: 10,
    },
    {
      id: 'learn-new-concept',
      title: 'Learn a new concept',
      description: 'Spend a calm ten minutes reading or pondering a fascinating idea.',
      durationMinutes: 10,
      xpReward: 20,
      companion: {
        kind: 'concept',
        label: 'Read idea',
        prompt: concept.prompt,
        detail: concept.detail,
      },
    },
    {
      id: 'mindful-rest-break',
      title: 'Take a mindful rest break',
      description: 'Set down your screen, soften your shoulders, and breathe slowly. Rest counts.',
      durationMinutes: 5,
      xpReward: 10,
      companion: {
        kind: 'breathe',
        label: 'Breath guide',
        prompt: 'Inhale gently as the circle widens, and exhale slowly as it settles.',
      },
    },
  ];

  // Deterministic rotation so each new local day surfaces a fresh order
  // while keeping "Take a mindful rest break" always accessible in the day's mix.
  const rotated = [...allCore];
  const offset = seed % rotated.length;
  const shifted = rotated.slice(offset).concat(rotated.slice(0, offset));

  const restQuest = shifted.find((q) => q.id === 'mindful-rest-break');
  const others = shifted.filter((q) => q.id !== 'mindful-rest-break');

  if (!restQuest) {
    return shifted;
  }

  // Place mindful rest within the first 5 quests so rest is always visible daily
  return [...others.slice(0, 4), restQuest, ...others.slice(4)];
}

export function getStageForXp(xp: number): PlantStage {
  if (xp >= 100) return 'flower';
  if (xp >= 60) return 'plant';
  if (xp >= 30) return 'sprout';
  return 'seed';
}

export function getStageDefinition(stage: PlantStage): StageDefinition {
  return PLANT_STAGES.find((s) => s.id === stage) ?? PLANT_STAGES[0];
}

export function getNextStageInfo(xp: number): { label: string; remaining: number } | null {
  if (xp < 30) return { label: 'Sprout', remaining: 30 - xp };
  if (xp < 60) return { label: 'Plant', remaining: 60 - xp };
  if (xp < 100) return { label: 'Flower', remaining: 100 - xp };
  return null;
}

export function pickCompletionMessage(questId: string, totalXp: number): string {
  const index = (questId.length + totalXp) % COMPLETION_MESSAGES.length;
  return COMPLETION_MESSAGES[index];
}
