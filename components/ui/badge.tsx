import * as React from 'react';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'good' | 'warn' | 'danger';

const tones: Record<Tone, string> = {
  neutral: 'border-border bg-secondary text-secondary-foreground',
  good: 'border-primary/40 bg-primary/10 text-primary',
  warn: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive-foreground',
};

export function Badge({
  className,
  tone = 'neutral',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
