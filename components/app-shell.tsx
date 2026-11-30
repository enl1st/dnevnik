'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, History, LineChart, Lock, Plus, Settings } from 'lucide-react';
import { useVault } from '@/store/vault';
import { APP_NAME } from '@/lib/copy';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/today/', label: 'Сегодня', icon: CalendarDays },
  { href: '/history/', label: 'История', icon: History },
  { href: '/log/', label: 'Записать', icon: Plus, primary: true },
  { href: '/insights/', label: 'Анализ', icon: LineChart },
  { href: '/settings/', label: 'Настройки', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lock = useVault((s) => s.lock);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
      >
        К содержимому
      </a>

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link href="/today/" className="flex items-center gap-2 text-sm font-medium tracking-wide text-muted-foreground">
            <i data-lucide="book-open" className="h-4 w-4 text-primary" aria-hidden="true" />
            {APP_NAME}
          </Link>
          <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={lock}
            className="flex h-9 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Lock className="h-4 w-4" aria-hidden />
            Закрыть
          </button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-4">
        {children}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/50 bg-background/95 backdrop-blur safe-bottom"
        aria-label="Основная навигация"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-5 px-2 pt-1.5">
          {TABS.map((tab) => {
            const active = pathname === tab.href || pathname === tab.href.slice(0, -1);
            const Icon = tab.icon;
            if (tab.primary) {
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className="tap flex flex-col items-center gap-1 py-1"
                  aria-label={tab.label}
                  aria-current={active ? 'page' : undefined}
                >
                  <span
                    className={cn(
                      'flex h-11 w-11 -translate-y-2 items-center justify-center rounded-full text-primary-foreground transition-transform',
                      active
                        ? 'bg-primary ring-2 ring-primary/40'
                        : 'bg-primary/90 shadow-lg shadow-black/40',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-[11px] text-muted-foreground">{tab.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'tap flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                    active ? 'bg-primary/15' : 'bg-transparent',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
