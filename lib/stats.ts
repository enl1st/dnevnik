/** Детерминированный ГПСЧ: тесты и p-value воспроизводимы. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ранги со средним значением для совпадающих наблюдений. */
export function rankValues(x: number[]): number[] {
  const idx = x.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(x.length).fill(0);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j += 1;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) ranks[idx[k].i] = avg;
    i = j + 1;
  }
  return ranks;
}

export function spearman(x: number[], y: number[]): number | null {
  if (x.length !== y.length || x.length < 3) return null;
  const rx = rankValues(x);
  const ry = rankValues(y);
  const mx = rx.reduce((s, v) => s + v, 0) / rx.length;
  const my = ry.reduce((s, v) => s + v, 0) / ry.length;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < rx.length; i += 1) {
    const a = rx[i] - mx;
    const b = ry[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return null;
  return num / Math.sqrt(dx * dy);
}

function shuffle<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

/**
 * Перестановочный тест: устойчив к ненормальности и малому n.
 * Возвращает двустороннее p.
 */
export function permutationPValue(
  x: number[],
  y: number[],
  observed: number,
  iterations = 2000,
  seed = 20_260_101,
): number {
  const rng = mulberry32(seed);
  const shuffled = [...y];
  const target = Math.abs(observed) - 1e-12;
  let hits = 0;
  for (let k = 0; k < iterations; k += 1) {
    shuffle(shuffled, rng);
    const r = spearman(x, shuffled);
    if (r !== null && Math.abs(r) >= target) hits += 1;
  }
  return (hits + 1) / (iterations + 1);
}

/** Поправка Бенджамини — Хохберга. Возвращает скорректированные p в исходном порядке. */
export function benjaminiHochberg(ps: number[]): number[] {
  const m = ps.length;
  if (m === 0) return [];
  const order = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  const adjusted = new Array<number>(m).fill(0);
  let prev = 1;
  for (let k = m - 1; k >= 0; k -= 1) {
    const value = Math.min(prev, (order[k].p * m) / (k + 1));
    adjusted[order[k].i] = Math.min(1, value);
    prev = value;
  }
  return adjusted;
}
