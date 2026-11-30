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
        'tap inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors duration-150',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border-strong bg-transparent text-text-2 hover:border-border-strong hover:bg-accent hover:text-foreground active:bg-accent/70',
        className,
      )}
      {...props}
    />
  ),
);
Chip.displayName = 'Chip';
