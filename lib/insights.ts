import type { Checkin, Entry, Profile, Trigger } from './types';
import { addDays, computeMetrics, dayKeyFromTs, diffDays } from './metrics';
import { num, pct, pluralRu, times } from './format';
import { TRIGGER_ACCUSATIVE } from './copy';

export type InsightKind = 'observation' | 'question' | 'navigate';

export interface InsightAction {
  label: string;
  href: string;
}

export interface Insight {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  action?: InsightAction;
}

export interface InsightInput {
  entries: Entry[];
  checkins: Checkin[];
  profile: Profile;
  today: string;
  windowDays?: number;
  dismissed?: Record<string, string>;
}

function observation(input: InsightInput, windowDays: number): Insight | null {
  const metrics = computeMetrics({
    entries: input.entries,
    today: input.today,
    windowDays,
    observedFrom: dayKeyFromTs(input.profile.createdAt),
  });
  if (metrics.baselinePerWeek === null || metrics.observedDays < 14) return null;

  const rate = metrics.baselinePerWeek;
  const deviation =
    metrics.z !== null && Math.abs(metrics.z) >= 1
      ? `это ${metrics.z > 0 ? 'выше' : 'ниже'} твоего обычного уровня`
      : 'это в пределах твоих обычных колебаний';

  return {
    id: 'obs:baseline',
    kind: 'observation',
    title: 'Твой обычный уровень',
    body: `За последние ${metrics.baselineDays} ${pluralRu(
      metrics.baselineDays,
      'день',
      'дня',
      'дней',
    )} — в среднем ${num(rate)} ${times(rate)} в неделю. За ${windowDays} ${pluralRu(
      windowDays,
      'день',
      'дня',
      'дней',
    )} — ${metrics.inWindow} ${times(metrics.inWindow)}, ${deviation}.`,
  };
}

function question(input: InsightInput): Insight | null {
  const from = addDays(input.today, -27);
  const recent = input.entries.filter((e) => e.localDate >= from && e.localDate <= input.today);
  if (recent.length < 14) return null;

  const counts = new Map<Trigger, number>();
  for (const entry of recent) {
    for (const trigger of entry.triggers) {
      counts.set(trigger, (counts.get(trigger) ?? 0) + 1);
    }
  }

  let topTrigger: Trigger | null = null;
  let topShare = 0;
  for (const [trigger, count] of counts) {
    const share = count / recent.length;
    if (share >= 0.6 && share > topShare) {
      topTrigger = trigger;
      topShare = share;
    }
  }

  if (topTrigger) {
    return {
      id: `q:trigger:${topTrigger}`,
      kind: 'question',
      title: 'Паттерн в триггерах',
      body: `Ты отмечаешь ${TRIGGER_ACCUSATIVE[topTrigger]} как триггер в ${pct(
        topShare,
      )} записей за 4 недели. Хочешь посмотреть на это?`,
      action: { label: 'Разобрать', href: '/insights/' },
    };
  }

  const regretShare = recent.filter((e) => e.regret).length / recent.length;
  if (regretShare >= 0.3) {
    return {
      id: 'q:regret',
      kind: 'question',
      title: 'Сожаление после',
      body: `В ${pct(regretShare)} записей за 4 недели есть сожаление после. Посмотреть, с чем это связано?`,
      action: { label: 'Разобрать', href: '/insights/' },
    };
  }

  const deltas = recent
    .filter((e) => e.moodBefore != null && e.moodAfter != null)
    .map((e) => (e.moodAfter as number) - (e.moodBefore as number));
  if (deltas.length >= 14) {
    const mean = deltas.reduce((s, d) => s + d, 0) / deltas.length;
    if (mean <= -0.8) {
      return {
        id: 'q:mood-drop',
        kind: 'question',
        title: 'Настроение после',
        body: `После записи настроение в среднем ниже на ${num(Math.abs(mean))} балла (${deltas.length} ${pluralRu(
          deltas.length,
          'запись',
          'записи',
          'записей',
        )}). Заметил?`,
        action: { label: 'Разобрать', href: '/insights/' },
      };
    }
  }

  return null;
}

function navigate(input: InsightInput): Insight | null {
  const recentCheckins = input.checkins
    .filter((c) => !c.skipped && c.weekStart >= addDays(input.today, -21) && c.weekStart <= input.today)
    .sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1));

  const flagged = recentCheckins.filter((c) => c.control <= 2 || c.regret >= 4);
  const byCheckins =
    flagged.length >= 2 && Math.abs(diffDays(flagged[0].weekStart, flagged[1].weekStart)) <= 10;

  const regretRecent = input.entries.filter(
    (e) => e.localDate >= addDays(input.today, -13) && e.localDate <= input.today && e.regret,
  ).length;
  const byEntries = regretRecent >= 3;

  if (!byCheckins && !byEntries) return null;

  return {
    id: 'nav:distress',
    kind: 'navigate',
    title: 'Стоит обратить внимание',
    body:
      'В отметках за последние две недели есть сожаления или слабый контроль. Это не про количество — это про то, как тебе с этим. Можно пройти короткий опросник или сразу посмотреть, куда обратиться.',
    action: { label: 'Пройти опросник', href: '/screening/' },
  };
}

/**
 * Три типа сообщений, в порядке важности. Никаких оценок частоты.
 */
export function generateInsights(input: InsightInput): Insight[] {
  const windowDays = input.windowDays ?? 30;
  const result: Insight[] = [];
  const nav = navigate(input);
  if (nav) result.push(nav);
  const q = question(input);
  if (q) result.push(q);
  const obs = observation(input, windowDays);
  if (obs) result.push(obs);
  return result;
}

export function isVisible(insight: Insight, dismissed: Record<string, string>, today: string): boolean {
  const until = dismissed[insight.id];
  return !until || until < today;
}

export function visibleInsights(insights: Insight[], dismissed: Record<string, string>, today: string): Insight[] {
  return insights.filter((i) => isVisible(i, dismissed, today));
}
