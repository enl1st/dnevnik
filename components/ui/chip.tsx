'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, active = false, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
        active
          ? 'border-primary bg-primary/15 text-primary'
          : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground',
        className,
      )}
      {...props}
    />
  ),
);
Chip.displayName = 'Chip';
