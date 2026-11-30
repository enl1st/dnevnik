'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useVault } from '@/store/vault';
import {
  addDays,
  computeMetrics,
  dayKeyFromTs,
  rollingWeeklyRate,
  todayKey,
  weekdayIndex,
} from '@/lib/metrics';
import { generateInsights, visibleInsights } from '@/lib/insights';
import { WEEKDAYS_SHORT, formatDayLong, num, signed } from '@/lib/format';
import { GOAL_DISCLAIMER } from '@/lib/copy';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heatmap } from '@/components/heatmap';
import { FrequencyChart } from '@/components/frequency-chart';
import { MetricCards } from '@/components/metric-cards';
import { InsightList } from '@/components/insight-list';

export default function TodayPage() {
  const vault = useVault((s) => s.vault);
  const dismissInsight = useVault((s) => s.dismissInsight);
  const [windowDays, setWindowDays] = useState(30);
  const today = todayKey();

  const view = useMemo(() => {
    if (!vault) return null;
    const metrics = computeMetrics({
      entries: vault.entries,
      today,
      windowDays,
      observedFrom: dayKeyFromTs(vault.profile.createdAt),
    });
    const series = rollingWeeklyRate(vault.entries, today, windowDays);
    const insights = visibleInsights(
      generateInsights({
        entries: vault.entries,
        checkins: vault.checkins,
        profile: vault.profile,
        today,
        windowDays,
      }),
      vault.dismissed,
      today,
    );
    return { metrics, series, insights };
  }, [vault, today, windowDays]);

  if (!vault || !view) return null;

  const goal = vault.profile.goal;
  const target = vault.profile.targetPerWeek;

  return (
    <div className="flex flex-col gap-5">
      <div data-hero className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-muted-foreground">
            {WEEKDAYS_SHORT[weekdayIndex(today)]} · личный дневник
          </p>
          <h1 className="display mt-3 text-4xl font-semibold sm:text-5xl">{formatDayLong(today)}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Только на этом устройстве. Без оценок и внешних сравнений.
          </p>
        </div>
        <Button asChild className="shrink-0 self-start sm:self-auto">
          <Link href="/log/">
            <Plus className="h-4 w-4" aria-hidden />
            Записать
          </Link>
        </Button>
      </div>

      {vault.entries.length === 0 ? (
        <Card data-aos="fade-up" className="animate__animated animate__fadeIn p-6">
          <p className="eyebrow text-primary">Первый шаг</p>
          <h2 className="display mt-3 text-2xl font-semibold">Начни с одной записи</h2>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
            Занимает меньше 15 секунд: время уже стоит текущее, остальное — по желанию. Через две
            недели появятся первые наблюдения.
          </p>
          <Button asChild className="mt-5">
            <Link href="/log/">
              Записать
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        </Card>
      ) : null}

      {(goal === 'decrease' || goal === 'increase') && target ? (
        <Card data-aos="fade-up" className="p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted-foreground">Твоя цель</p>
            <p className="text-sm tabular">
              {goal === 'decrease' ? 'не чаще' : 'не реже'} {num(target)} в неделю
            </p>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted-foreground">Сейчас</p>
            <p className="text-sm tabular">
              {view.metrics.perWeek === null ? '—' : num(view.metrics.perWeek)}
            </p>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{GOAL_DISCLAIMER}</p>
        </Card>
      ) : null}

      <Card data-aos="fade-up" className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="display text-lg font-semibold">Последние 90 дней</h2>
          <Link href="/history/" className="text-xs text-muted-foreground hover:text-foreground">
            Вся история
          </Link>
        </div>
        <Heatmap entries={vault.entries} today={today} days={90} />
      </Card>

      <MetricCards metrics={view.metrics} />

      <Card data-aos="fade-up" className="p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="display text-lg font-semibold">Частота</h2>
          <Tabs value={String(windowDays)} onValueChange={(value) => setWindowDays(Number(value))}>
            <TabsList>
              <TabsTrigger value="7">7 дн</TabsTrigger>
              <TabsTrigger value="30">30 дн</TabsTrigger>
              <TabsTrigger value="90">90 дн</TabsTrigger>
            </TabsList>
            <TabsContent value="7" className="sr-only" />
            <TabsContent value="30" className="sr-only" />
            <TabsContent value="90" className="sr-only" />
          </Tabs>
        </div>
        <FrequencyChart data={view.series} baseline={view.metrics.baselinePerWeek} />
        <p className="mt-1 text-xs text-muted-foreground">
          Линия — среднее за скользящие 7 дней. Пунктир — твой обычный уровень за 28 дней.
        </p>
        {view.metrics.z !== null ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Отклонение от базы: z = {signed(view.metrics.z)}. Это описание разброса, а не оценка.
          </p>
        ) : null}
      </Card>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="display text-lg font-semibold">Что видно</h2>
          <Link href="/insights/" className="text-xs text-muted-foreground hover:text-foreground">
            Анализ
          </Link>
        </div>
        <InsightList
          insights={view.insights}
          onDismiss={(id) => {
            const insight = view.insights.find((item) => item.id === id);
            const days = insight?.kind === 'navigate' ? 3 : insight?.kind === 'recommendation' ? 7 : 14;
            dismissInsight(id, addDays(today, days));
          }}
        />
      </section>

      <p className="px-1 text-xs text-muted-foreground">
        <Link href="/science/" className="underline underline-offset-4">
          Откуда цифры
        </Link>{' '}
        — источники и уровень доказательности.
      </p>
    </div>
  );
}
