const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export const WEEKDAYS_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Формат для <input type="datetime-local"> в локальной зоне. */
export function toLocalInputValue(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(
    d.getMinutes(),
  )}`;
}

export function fromLocalInputValue(value: string): number {
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : Date.now();
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** "29 ноября" из ключа "2026-11-29". */
export function formatDayLong(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return `${d} ${MONTHS_GEN[m - 1]}${y !== new Date().getFullYear() ? ` ${y}` : ''}`;
}

export function formatDayShort(dayKey: string): string {
  const [, m, d] = dayKey.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]}`;
}

export function formatMonth(dayKey: string): string {
  const [y, m] = dayKey.split('-').map(Number);
  return `${MONTHS_GEN[m - 1]} ${y}`;
}

/**
 * Русские формы множественного числа.
 * Дробные значения всегда получают форму «few» («2,1 раза»).
 */
export function pluralRu(n: number, one: string, few: string, many: string): string {
  const rounded = Math.round(n);
  if (Math.abs(n - rounded) > 0.05) return few;
  const abs = Math.abs(rounded);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function times(n: number): string {
  return pluralRu(n, 'раз', 'раза', 'раз');
}

export function days(n: number): string {
  return pluralRu(n, 'день', 'дня', 'дней');
}

/** Число с запятой и фиксированным числом знаков. */
export function num(n: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round(n * factor) / factor;
  const text = rounded.toFixed(digits);
  return digits === 0 ? text : text.replace('.', ',').replace(/,0+$/, '');
}

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function signed(n: number, digits = 1): string {
  const s = num(Math.abs(n), digits);
  return n >= 0 ? `+${s}` : `−${s}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
