import type { Entry } from './types';
import { pad2 } from './format';

export const DAY_MS = 86_400_000;
export const BASELINE_DAYS = 28;
export const MIN_BASELINE_DAYS = 7;

/* ------------------------------------------------------------------ */
/* Календарные ключи                                                   */
/* ------------------------------------------------------------------ */

export function dayKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function dayKeyFromTs(ts: number): string {
  return dayKeyFromDate(new Date(ts));
}

export function todayKey(now: number = Date.now()): string {
  return dayKeyFromTs(now);
}

/** Ключ -> UTC-полночь. Арифметика по дням не зависит от DST. */
export function parseDayKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function formatDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function addDays(key: string, n: number): string {
  return formatDayKey(parseDayKey(key) + n * DAY_MS);
}

/** a - b в днях. */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDayKey(a) - parseDayKey(b)) / DAY_MS);
}

/** 0 = понедельник. */
export function weekdayIndex(key: string): number {
  return (new Date(parseDayKey(key)).getUTCDay() + 6) % 7;
}

export function isWeekStart(key: string): boolean {
  return weekdayIndex(key) === 0;
}

export function weekStartOf(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

/* ------------------------------------------------------------------ */
/* Метрики                                                             */
/* ------------------------------------------------------------------ */

export function countInRange(entries: Entry[], from: string, to: string): number {
  let n = 0;
  for (const e of entries) {
    if (e.localDate >= from && e.localDate <= to) n += 1;
  }
  return n;
}

export function dayCounts(entries: Entry[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of entries) map.set(e.localDate, (map.get(e.localDate) ?? 0) + 1);
  return map;
}

export interface Trend {
  ratio: number;
  low: number;
  high: number;
  direction: 'up' | 'down' | 'flat';
  recent: number;
  previous: number;
}

export interface MetricsInput {
  entries: Entry[];
  today: string;
  windowDays: number;
  /** День, с которого приложение ведёт наблюдение (обычно день онбординга). */
  observedFrom?: string | null;
}

export interface Metrics {
  total: number;
  inWindow: number;
  windowDays: number;
  perWeek: number | null;
  baselinePerWeek: number | null;
  baselineDays: number;
  baselineCount: number;
  z: number | null;
  lastAt: number | null;
  daysSinceLast: number | null;
  meanIntervalDays: number | null;
  medianIntervalDays: number | null;
  longestGapDays: number | null;
  observedDays: number;
  trend: Trend | null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeMetrics(input: MetricsInput): Metrics {
  const { entries, today, windowDays } = input;
  const sorted = [...entries].sort((a, b) => a.at - b.at);

  const from = addDays(today, -(windowDays - 1));
  const inWindow = countInRange(sorted, from, today);
  // Нет записей — нет и частоты: «—», а не «0».
  const perWeek = entries.length > 0 && windowDays > 0 ? inWindow / (windowDays / 7) : null;

  const firstKey = sorted.length > 0 ? sorted[0].localDate : null;
  const observedDays = input.observedFrom
    ? Math.max(0, diffDays(today, input.observedFrom) + 1)
    : firstKey
      ? Math.max(0, diffDays(today, firstKey) + 1)
      : 0;

  // База: 28 полных дней, заканчивая вчера. Сегодня не входит.
  const baselineDays = Math.min(BASELINE_DAYS, Math.max(0, observedDays - 1));
  const baselineCount =
    baselineDays >= MIN_BASELINE_DAYS
      ? countInRange(sorted, addDays(today, -baselineDays), addDays(today, -1))
      : 0;
  const baselinePerWeek =
    baselineDays >= MIN_BASELINE_DAYS ? baselineCount / (baselineDays / 7) : null;

  let z: number | null = null;
  if (baselinePerWeek !== null) {
    const lambda = baselinePerWeek * (windowDays / 7);
    if (lambda >= 1) z = (inWindow - lambda) / Math.sqrt(lambda);
  }

  const lastAt = sorted.length > 0 ? sorted[sorted.length - 1].at : null;
  const daysSinceLast =
    sorted.length > 0 ? Math.max(0, diffDays(today, sorted[sorted.length - 1].localDate)) : null;

  const deltas: number[] = [];
  for (let i = 1; i < sorted.length; i += 1) {
    deltas.push((sorted[i].at - sorted[i - 1].at) / DAY_MS);
  }
  const meanIntervalDays =
    deltas.length > 0 ? deltas.reduce((s, d) => s + d, 0) / deltas.length : null;
  const medianIntervalDays = deltas.length > 0 ? median(deltas) : null;
  const longestGapDays = deltas.length > 0 ? Math.max(...deltas) : null;

  // Тренд: последние 14 дней против предыдущих 14. CI по методу Каца.
  const recent = countInRange(sorted, addDays(today, -13), today);
  const previous = countInRange(sorted, addDays(today, -27), addDays(today, -14));
  let trend: Trend | null = null;
  if (recent + previous >= 5) {
    const a = recent + 0.5;
    const b = previous + 0.5;
    const ratio = a / b;
    const se = Math.sqrt(1 / a + 1 / b);
    const low = Math.exp(Math.log(ratio) - 1.96 * se);
    const high = Math.exp(Math.log(ratio) + 1.96 * se);
    const direction: Trend['direction'] = low > 1 ? 'up' : high < 1 ? 'down' : 'flat';
    trend = { ratio, low, high, direction, recent, previous };
  }

  return {
    total: sorted.length,
    inWindow,
    windowDays,
    perWeek,
    baselinePerWeek,
    baselineDays,
    baselineCount,
    z,
    lastAt,
    daysSinceLast,
    meanIntervalDays,
    medianIntervalDays,
    longestGapDays,
    observedDays,
    trend,
  };
}

/* ------------------------------------------------------------------ */
/* Ряды для графиков                                                   */
/* ------------------------------------------------------------------ */

export interface DayPoint {
  day: string;
  count: number;
}

export function dailyCounts(entries: Entry[], today: string, days: number): DayPoint[] {
  const counts = dayCounts(entries);
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = addDays(today, -i);
    out.push({ day, count: counts.get(day) ?? 0 });
  }
  return out;
}

/**
 * Скользящее окно 7 дней -> «раз в неделю» для каждого дня.
 * Окно считается полностью, даже если выходит за левую границу графика,
 * поэтому первые точки не занижены.
 */
export function rollingWeeklyRate(
  entries: Entry[],
  today: string,
  days: number,
): Array<{ day: string; rate: number }> {
  const counts = dayCounts(entries);
  const out: Array<{ day: string; rate: number }> = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = addDays(today, -i);
    let sum = 0;
    for (let k = 0; k < 7; k += 1) sum += counts.get(addDays(day, -k)) ?? 0;
    out.push({ day, rate: sum });
  }
  return out;
}

export function maxCount(points: DayPoint[]): number {
  return points.reduce((m, p) => Math.max(m, p.count), 0);
}

/** 0..4 для хитмапа. */
export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (max <= 1) return 4;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}
