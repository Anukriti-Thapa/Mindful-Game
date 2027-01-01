import {
  CustomQuest,
  PlantStage,
  PREDEFINED_XP_OPTIONS,
  PredefinedXpReward,
  getLocalDateKey,
  getStageForXp,
} from '../data/quests';

const STORAGE_KEY = 'bedquest_state_v1';

export interface BedQuestState {
  totalXp: number;
  plantStage: PlantStage;
  completedQuestIds: string[];
  skippedQuestIds: string[];
  lastQuestDate: string;
  customQuests: CustomQuest[];
  totalQuestsCompleted: number;
  gardensBloomed: number;
  bloomModalDismissedForRun: boolean;
  soundEnabled: boolean;
}

export function createInitialState(today: string = getLocalDateKey()): BedQuestState {
  return {
    totalXp: 0,
    plantStage: 'seed',
    completedQuestIds: [],
    skippedQuestIds: [],
    lastQuestDate: today,
    customQuests: [],
    totalQuestsCompleted: 0,
    gardensBloomed: 0,
    bloomModalDismissedForRun: false,
    soundEnabled: true,
  };
}

function isValidPredefinedXp(val: unknown): val is PredefinedXpReward {
  return typeof val === 'number' && PREDEFINED_XP_OPTIONS.includes(val as PredefinedXpReward);
}

function sanitizeCustomQuests(raw: unknown): CustomQuest[] {
  if (!Array.isArray(raw)) return [];
  const valid: CustomQuest[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as CustomQuest).id === 'string' &&
      typeof (item as CustomQuest).title === 'string' &&
      (item as CustomQuest).title.trim().length > 0
    ) {
      const cq = item as CustomQuest;
      valid.push({
        id: cq.id,
        title: cq.title.trim().slice(0, 80),
        description: typeof cq.description === 'string' ? cq.description.trim().slice(0, 180) : '',
        durationMinutes:
          typeof cq.durationMinutes === 'number' && cq.durationMinutes > 0 && cq.durationMinutes <= 60
            ? Math.round(cq.durationMinutes)
            : 5,
        xpReward: isValidPredefinedXp(cq.xpReward) ? cq.xpReward : 10,
        createdAt: typeof cq.createdAt === 'string' ? cq.createdAt : getLocalDateKey(),
      });
    }
  }
  return valid;
}

export function refreshForNewDay(state: BedQuestState, today: string = getLocalDateKey()): BedQuestState {
  if (state.lastQuestDate === today) {
    return state;
  }
  // Missing a day never reduces XP or plant stage.
  return {
    ...state,
    completedQuestIds: [],
    skippedQuestIds: [],
    lastQuestDate: today,
  };
}

export function loadState(): BedQuestState {
  const today = getLocalDateKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState(today);
    const parsed = JSON.parse(raw) as Partial<BedQuestState>;

    const totalXp =
      typeof parsed.totalXp === 'number' && Number.isFinite(parsed.totalXp) && parsed.totalXp >= 0
        ? Math.floor(parsed.totalXp)
        : 0;

    const hydrated: BedQuestState = {
      totalXp,
      plantStage: getStageForXp(totalXp),
      completedQuestIds: Array.isArray(parsed.completedQuestIds)
        ? parsed.completedQuestIds.filter((id): id is string => typeof id === 'string')
        : [],
      skippedQuestIds: Array.isArray(parsed.skippedQuestIds)
        ? parsed.skippedQuestIds.filter((id): id is string => typeof id === 'string')
        : [],
      lastQuestDate: typeof parsed.lastQuestDate === 'string' ? parsed.lastQuestDate : today,
      customQuests: sanitizeCustomQuests(parsed.customQuests),
      totalQuestsCompleted:
        typeof parsed.totalQuestsCompleted === 'number' && parsed.totalQuestsCompleted >= 0
          ? Math.floor(parsed.totalQuestsCompleted)
          : 0,
      gardensBloomed:
        typeof parsed.gardensBloomed === 'number' && parsed.gardensBloomed >= 0
          ? Math.floor(parsed.gardensBloomed)
          : 0,
      bloomModalDismissedForRun: Boolean(parsed.bloomModalDismissedForRun),
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };

    return refreshForNewDay(hydrated, today);
  } catch {
    return createInitialState(today);
  }
}

export function saveState(state: BedQuestState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full or unavailable; fail quietly without interrupting gameplay
  }
}
