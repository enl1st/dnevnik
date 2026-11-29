'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDayShort, num } from '@/lib/format';

interface Point {
  day: string;
  rate: number;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const value = payload[0]?.value ?? 0;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-lg">
      <p className="text-muted-foreground">{label}</p>
      <p className="tabular text-foreground">{num(value, 1)} в неделю</p>
    </div>
  );
}

export function FrequencyChart({
  data,
  baseline,
}: {
  data: Point[];
  baseline: number | null;
}) {
  const chartData = data.map((point) => ({ ...point, label: formatDayShort(point.day) }));
  const maxValue = Math.max(
    2,
    ...chartData.map((point) => point.rate),
    baseline ?? 0,
  );
  const domainMax = Math.ceil(maxValue + 1);

  return (
    <div className="h-56 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 12, right: 6, bottom: 0, left: -18 }}>
          <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={28}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, domainMax]}
            allowDecimals={false}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip content={<ChartTooltip />} />
          {baseline !== null ? (
            <ReferenceLine
              y={baseline}
              stroke="hsl(var(--chart-2))"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
          ) : null}
          <Line
            type="monotone"
            dataKey="rate"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
