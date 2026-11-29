'use client';

import Link from 'next/link';
import { Eye, HelpCircle, Lightbulb, ShieldAlert, X } from 'lucide-react';
import type { Insight } from '@/lib/insights';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { cn } from '@/lib/utils';

const META = {
  observation: { label: 'Наблюдение', icon: Eye, tone: 'text-muted-foreground' },
  question: { label: 'Вопрос', icon: HelpCircle, tone: 'text-chart-2' },
  recommendation: { label: 'Можно попробовать', icon: Lightbulb, tone: 'text-primary' },
  navigate: { label: 'Стоит обратить внимание', icon: ShieldAlert, tone: 'text-amber-300' },
} as const;

export function InsightList({
  insights,
  onDismiss,
}: {
  insights: Insight[];
  onDismiss?: (id: string) => void;
}) {
  if (insights.length === 0) {
    return (
      <Card className="p-5 text-sm text-muted-foreground">
        <p className="font-medium text-foreground/90">Пока рано делать выводы</p>
        <p className="mt-1 leading-relaxed">
          Записывай без спешки — через пару недель появятся первые наблюдения.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {insights.map((insight) => {
        const meta = META[insight.kind];
        const Icon = meta.icon;
        return (
          <Card key={insight.id} className="p-4">
            <div className="flex items-start gap-3">
              <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary/70', meta.tone)}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('text-[11px] font-medium uppercase tracking-wide', meta.tone)}>{meta.label}</p>
                <h3 className="mt-1 text-sm font-medium leading-snug">{insight.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{insight.body}</p>
                {insight.action ? (
                  <Button asChild variant="link" className="mt-2 h-auto p-0 text-sm font-medium">
                    <Link href={insight.action.href}>{insight.action.label}</Link>
                  </Button>
                ) : null}
              </div>
              {onDismiss ? (
                <button
                  type="button"
                  onClick={() => onDismiss(insight.id)}
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-label="Скрыть на время"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              ) : null}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
