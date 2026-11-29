import type { Entry } from './types';
import { addDays } from './metrics';
import { benjaminiHochberg, permutationPValue, spearman } from './stats';

export type CorrKey = 'moodBefore' | 'stress' | 'sleepHours' | 'porn';

export const CORR_LABELS: Record<CorrKey, string> = {
  moodBefore: 'настроение до',
  stress: 'стресс',
  sleepHours: 'сон',
  porn: 'порно',
};

export const MIN_CORR_N = 14;

export interface Correlation {
  key: CorrKey;
  label: string;
  /** Сколько дней с записями и заполненным полем попало в анализ. */
  n: number;
  rho: number | null;
  p: number | null;
  /** p с поправкой на множественные сравнения. */
  pAdj: number | null;
  enough: boolean;
  direction: 'positive' | 'negative' | 'none';
}

interface DayBucket {
  count: number;
  moodBefore: number[];
  stress: number[];
  sleepHours: number[];
  porn: number[];
}

/**
 * Корреляции считаются по дням: «сколько раз в день» против «среднего значения
 * поля за этот день». Это честнее, чем смешивать записи и дни.
 */
export function computeCorrelations(
  entries: Entry[],
  today: string,
  days = 90,
): Correlation[] {
  const from = addDays(today, -(days - 1));
  const buckets = new Map<string, DayBucket>();

  for (const e of entries) {
    if (e.localDate < from || e.localDate > today) continue;
    let b = buckets.get(e.localDate);
    if (!b) {
      b = { count: 0, moodBefore: [], stress: [], sleepHours: [], porn: [] };
      buckets.set(e.localDate, b);
    }
    b.count += 1;
    if (e.moodBefore != null) b.moodBefore.push(e.moodBefore);
    if (e.stress != null) b.stress.push(e.stress);
    if (e.sleepHours != null) b.sleepHours.push(e.sleepHours);
    if (e.porn != null) b.porn.push(e.porn ? 1 : 0);
  }

  const dayKeys = [...buckets.keys()].sort();
  const keys: CorrKey[] = ['moodBefore', 'stress', 'sleepHours', 'porn'];
  const result: Correlation[] = [];

  for (const key of keys) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const day of dayKeys) {
      const bucket = buckets.get(day) as DayBucket;
      const values = bucket[key];
      if (values.length === 0) continue;
      xs.push(bucket.count);
      ys.push(values.reduce((s, v) => s + v, 0) / values.length);
    }

    const n = xs.length;
    let rho: number | null = null;
    let p: number | null = null;
    if (n >= MIN_CORR_N) {
      rho = spearman(xs, ys);
      if (rho !== null) p = permutationPValue(xs, ys, rho);
    }
    const enough = n >= MIN_CORR_N && rho !== null && p !== null;

    result.push({
      key,
      label: CORR_LABELS[key],
      n,
      rho,
      p,
      pAdj: null,
      enough,
      direction: rho === null ? 'none' : rho > 0.1 ? 'positive' : rho < -0.1 ? 'negative' : 'none',
    });
  }

  const tested = result.filter((c) => c.enough).map((c) => c.p as number);
  const adjusted = benjaminiHochberg(tested);
  let i = 0;
  for (const c of result) {
    if (c.enough) {
      c.pAdj = adjusted[i];
      i += 1;
    }
  }
  return result;
}
