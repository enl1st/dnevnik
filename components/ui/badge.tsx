import * as React from 'react';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'good' | 'warn' | 'danger';

const tones: Record<Tone, string> = {
  neutral: 'border-border bg-[hsl(var(--surface-2))] text-text-2',
  good: 'border-success/30 bg-success/10 text-success',
  warn: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
};

export function Badge({
  className,
  tone = 'neutral',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium num',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
