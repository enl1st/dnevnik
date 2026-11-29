import { newId } from './id';

export type Mood = 1 | 2 | 3 | 4 | 5;

export const TRIGGERS = ['boredom', 'anxiety', 'loneliness', 'habit', 'partner', 'other'] as const;
export type Trigger = (typeof TRIGGERS)[number];

export const PARTNERS = ['alone', 'with_partner', 'skip'] as const;
export type Partner = (typeof PARTNERS)[number];

export type Goal = 'observe' | 'decrease' | 'increase' | 'stats';

export const CONCERNS = ['frequency', 'control', 'mood', 'relationship', 'info'] as const;
export type Concern = (typeof CONCERNS)[number];

export interface Entry {
  id: string;
  /** Момент записи, epoch ms (UTC). */
  at: number;
  /** Локальная дата на момент записи: "YYYY-MM-DD". Ключ бакетинга. */
  localDate: string;
  /** Смещение часового пояса на момент записи, минуты. */
  tzOffsetMin: number;
  durationMin?: number | null;
  orgasm?: boolean;
  moodBefore?: Mood | null;
  moodAfter?: Mood | null;
  stress?: Mood | null;
  sleepHours?: number | null;
  porn?: boolean | null;
  triggers: Trigger[];
  partner?: Partner | null;
  /** «Сожалею после» — сигнал, не оценка. */
  regret?: boolean;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Checkin {
  id: string;
  /** Понедельник недели, "YYYY-MM-DD". */
  weekStart: string;
  control: Mood;
  regret: Mood;
  impact: Mood;
  skipped?: boolean;
}

export type ScreeningBand = 'low' | 'moderate' | 'elevated';

export interface Screening {
  id: string;
  takenAt: number;
  answers: number[];
  score: number;
  band: ScreeningBand;
  version: 1;
}

export interface Profile {
  ageConfirmedAt: number;
  createdAt: number;
  goal: Goal;
  /** Только если goal = decrease/increase. */
  targetPerWeek?: number | null;
  goalAckNotMedical: boolean;
  concerns: Concern[];
  retention: 'minimal' | 'full';
}

export interface Settings {
  /** 0 = без автоблокировки. */
  autolockMin: number;
  biometricGate: boolean;
}

export interface Vault {
  version: 1;
  profile: Profile;
  entries: Entry[];
  checkins: Checkin[];
  screenings: Screening[];
  settings: Settings;
  /** id инсайта -> дата, до которой его не показывать ("YYYY-MM-DD"). */
  dismissed: Record<string, string>;
}

export const VAULT_VERSION = 1 as const;

export const DEFAULT_SETTINGS: Settings = {
  autolockMin: 5,
  biometricGate: false,
};

export function emptyVault(profile: Profile, settings: Settings = DEFAULT_SETTINGS): Vault {
  return {
    version: VAULT_VERSION,
    profile,
    entries: [],
    checkins: [],
    screenings: [],
    settings,
    dismissed: {},
  };
}

export function makeEntry(partial: Partial<Entry> & Pick<Entry, 'at' | 'localDate'>): Entry {
  const now = Date.now();
  return {
    id: partial.id ?? newId(),
    at: partial.at,
    localDate: partial.localDate,
    tzOffsetMin: partial.tzOffsetMin ?? new Date(partial.at).getTimezoneOffset(),
    durationMin: partial.durationMin ?? null,
    orgasm: partial.orgasm ?? false,
    moodBefore: partial.moodBefore ?? null,
    moodAfter: partial.moodAfter ?? null,
    stress: partial.stress ?? null,
    sleepHours: partial.sleepHours ?? null,
    porn: partial.porn ?? null,
    triggers: partial.triggers ?? [],
    partner: partial.partner ?? null,
    regret: partial.regret ?? false,
    note: partial.note ?? '',
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}
