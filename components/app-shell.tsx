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

function isActive(pathname: string, href: string) {
  return pathname === href || pathname === href.slice(0, -1);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lock = useVault((s) => s.lock);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2"
      >
        К содержимому
      </a>

      {/* Редакционная боковая колонка — только на широких экранах */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border px-6 py-8 lg:flex">
        <Link href="/today/" className="display text-2xl font-semibold">
          {APP_NAME}
        </Link>
        <p className="eyebrow mt-2 text-muted-foreground">Личный выпуск · 18+</p>
        <div className="my-8 border-t border-border" />
        <nav aria-label="Основная навигация" className="flex flex-col gap-1">
          {TABS.filter((t) => !t.primary).map((tab, i) => {
            const active = isActive(pathname, tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors',
                  active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                )}
              >
                <span className="eyebrow w-4 text-muted-foreground/70">0{i + 1}</span>
                <Icon className="h-4 w-4" aria-hidden />
                {tab.label}
              </Link>
            );
          })}
          <Link
            href="/log/"
            aria-current={isActive(pathname, '/log/') ? 'page' : undefined}
            className="mt-4 flex items-center justify-center gap-2 bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Новая запись
          </Link>
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-5">
          <Link href="/science/" className="text-xs text-muted-foreground hover:text-foreground">
            Откуда цифры
          </Link>
          <button
            type="button"
            onClick={lock}
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden />
            Закрыть дневник
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Мобильная масто-шапка */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
          <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-5">
            <Link href="/today/" className="display text-lg font-semibold tracking-tight">
              {APP_NAME}
            </Link>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <button
                type="button"
                onClick={lock}
                aria-label="Закрыть дневник"
                className="tap flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Lock className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-28 pt-6 lg:pb-12 lg:pt-10">
          {children}
        </main>

        {/* Нижняя навигация — на телефоне и планшете */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur safe-bottom lg:hidden"
          aria-label="Основная навигация"
        >
          <div className="mx-auto grid w-full max-w-2xl grid-cols-5 px-1 pt-1">
            {TABS.map((tab) => {
              const active = isActive(pathname, tab.href);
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
                        'flex h-10 w-10 items-center justify-center rounded-md text-primary-foreground',
                        active ? 'bg-primary' : 'bg-primary/90',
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
                    'tap flex flex-col items-center gap-1 py-2 text-[11px] transition-colors',
                    active ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  <span className="relative flex h-8 w-8 items-center justify-center">
                    {active ? <span className="absolute -top-1 h-0.5 w-4 bg-primary" /> : null}
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
