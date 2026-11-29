import type { Checkin, Entry, Profile } from '../lib/types';
import { addDays, dayKeyFromTs } from '../lib/metrics';

export const TODAY = '2026-11-29';

let counter = 0;

export function entry(day: string, overrides: Partial<Entry> = {}): Entry {
  counter += 1;
  const base = Date.parse(`${day}T20:00:00Z`) + (counter % 7) * 60_000;
  return {
    id: `entry-${counter}`,
    at: base,
    localDate: day,
    tzOffsetMin: 0,
    durationMin: null,
    orgasm: true,
    moodBefore: null,
    moodAfter: null,
    stress: null,
    sleepHours: null,
    porn: null,
    triggers: [],
    partner: null,
    regret: false,
    note: '',
    createdAt: base,
    updatedAt: base,
    ...overrides,
  };
}

/** n записей подряд, заканчивая днём `end`, по одной в день. */
export function dailySeries(end: string, n: number, overrides: Partial<Entry> = {}): Entry[] {
  const out: Entry[] = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(entry(addDays(end, -i), overrides));
  return out;
}

export function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    ageConfirmedAt: Date.parse(`${addDays(TODAY, -60)}T09:00:00Z`),
    createdAt: Date.parse(`${addDays(TODAY, -60)}T09:00:00Z`),
    goal: 'observe',
    targetPerWeek: null,
    goalAckNotMedical: true,
    concerns: [],
    retention: 'full',
    ...overrides,
  };
}

export function checkin(weekStart: string, overrides: Partial<Checkin> = {}): Checkin {
  return {
    id: `checkin-${weekStart}`,
    weekStart,
    control: 4,
    regret: 1,
    impact: 1,
    ...overrides,
  };
}

export function daysAgoKey(n: number): string {
  return addDays(TODAY, -n);
}

export function createdKey(daysAgo: number): string {
  return dayKeyFromTs(profile().createdAt - daysAgo * 86_400_000);
}
