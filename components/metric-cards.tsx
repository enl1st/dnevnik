'use client';

import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { Metrics } from '@/lib/metrics';
import { num, pluralRu } from '@/lib/format';

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
}) {
  return (
    <div className="flex flex-col gap-2 px-1 py-4 sm:px-2">
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p className="display text-3xl font-semibold tabular sm:text-4xl">{value}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </div>
  );
}

export function MetricCards({ metrics }: { metrics: Metrics }) {
  const perWeek = metrics.perWeek;
  const baseline = metrics.baselinePerWeek;
  const trend = metrics.trend;

  const trendValue =
    trend === null ? (
      <span className="text-muted-foreground">—</span>
    ) : trend.direction === 'up' ? (
      <span className="flex items-center gap-1">
        <ArrowUpRight className="h-5 w-5" aria-hidden />×{num(trend.ratio)}
      </span>
    ) : trend.direction === 'down' ? (
      <span className="flex items-center gap-1">
        <ArrowDownRight className="h-5 w-5" aria-hidden />×{num(trend.ratio)}
      </span>
    ) : (
      <span className="flex items-center gap-1">
        <Minus className="h-5 w-5" aria-hidden />
        ровно
      </span>
    );

  return (
    <section data-aos="fade-up" aria-label="Ключевые показатели">
      <div className="grid grid-cols-2 gap-x-5 border-y border-border sm:gap-x-8">
        <div className="border-b border-border sm:border-b-0">
          <Metric
            label="В неделю"
            value={perWeek === null ? '—' : num(perWeek)}
            hint={`за ${metrics.windowDays} ${pluralRu(metrics.windowDays, 'день', 'дня', 'дней')}: ${metrics.inWindow}`}
          />
        </div>
        <div className="border-b border-border sm:border-b-0 sm:border-l sm:pl-5">
          <Metric
            label="Твой обычный уровень"
            value={baseline === null ? '—' : num(baseline)}
            hint={
              baseline === null
                ? 'нужно хотя бы 7 дней наблюдений'
                : `среднее за ${metrics.baselineDays} ${pluralRu(metrics.baselineDays, 'день', 'дня', 'дней')}`
            }
          />
        </div>
        <div>
          <Metric
            label="Дней без"
            value={metrics.daysSinceLast === null ? '—' : metrics.daysSinceLast}
            hint={
              metrics.total === 0
                ? 'пока нет записей'
                : `интервал обычно ${num(metrics.medianIntervalDays ?? 0)} ${pluralRu(
                    metrics.medianIntervalDays ?? 0,
                    'день',
                    'дня',
                    'дней',
                  )}`
            }
          />
        </div>
        <div className="sm:border-l sm:pl-5">
          <Metric
            label="Тренд"
            value={trendValue}
            hint={
              trend === null
                ? 'мало данных для сравнения'
                : `14 дней против предыдущих: ${trend.previous} → ${trend.recent}`
            }
          />
        </div>
      </div>
    </section>
  );
}
