'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Entry } from '@/lib/types';
import { useVault } from '@/store/vault';
import { formatDayLong, formatTime, pluralRu } from '@/lib/format';
import { TRIGGER_LABELS } from '@/lib/copy';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EntryForm } from '@/components/entry-form';

export default function HistoryPage() {
  const vault = useVault((s) => s.vault);
  const updateEntry = useVault((s) => s.updateEntry);
  const deleteEntry = useVault((s) => s.deleteEntry);
  const restoreEntry = useVault((s) => s.restoreEntry);

  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleted, setDeleted] = useState<Entry | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 7000);
    return () => clearTimeout(timer);
  }, [deleted]);

  const filtered = useMemo(() => {
    const sorted = [...(vault?.entries ?? [])].sort((a, b) => b.at - a.at);
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((entry) => {
      const hay = [
        entry.note,
        entry.localDate,
        formatDayLong(entry.localDate),
        formatTime(entry.at),
        ...entry.triggers.map((t) => TRIGGER_LABELS[t]),
        entry.porn ? 'порно' : '',
        entry.orgasm ? 'оргазм' : '',
        entry.regret ? 'сожаление' : '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [vault?.entries, query]);

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of filtered) {
      const list = map.get(entry.localDate) ?? [];
      list.push(entry);
      map.set(entry.localDate, list);
    }
    return [...map.entries()];
  }, [filtered]);

  if (!vault) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Записи</p>
          <h1 className="page-title mt-2">История</h1>
          <p className="mt-2 body-text">
            {vault.entries.length} {pluralRu(vault.entries.length, 'запись', 'записи', 'записей')}.
            Любую можно изменить или удалить.
          </p>
        </div>
        <Button asChild className="self-start sm:self-auto">
          <Link href="/log/">
            <Plus className="h-4 w-4" aria-hidden />
            Записать
          </Link>
        </Button>
      </div>

      {vault.entries.length > 0 ? (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-3" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по заметке, триггеру, дате"
            aria-label="Поиск по записям"
            className="pl-9"
          />
        </div>
      ) : null}

      {vault.entries.length === 0 ? (
        <Card className="p-6">
          <p className="eyebrow">Пусто</p>
          <h2 className="section-title mt-2">Записей пока нет</h2>
          <p className="body-text mt-2">Первая запись займёт меньше пятнадцати секунд.</p>
          <Button asChild className="mt-4">
            <Link href="/log/">Сделать первую</Link>
          </Button>
        </Card>
      ) : groups.length === 0 ? (
        <Card className="p-6">
          <p className="eyebrow">Ничего не найдено</p>
          <h2 className="section-title mt-2">По запросу пусто</h2>
          <p className="body-text mt-2">Попробуй другой запрос или очисти поиск.</p>
          <Button variant="secondary" className="mt-4" onClick={() => setQuery('')}>
            Очистить поиск
          </Button>
        </Card>
      ) : null}

      <div className="stack">
        {groups.map(([day, entries]) => (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wide text-text-2">
              {formatDayLong(day)}
            </h2>
            {entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setEditing(entry)}
                className="tap flex w-full items-start gap-4 border-b border-border py-3 text-left transition-colors duration-150 hover:bg-accent/40 active:bg-accent/70"
              >
                <span className="w-12 shrink-0 pt-0.5 text-sm tabular text-text-2">
                  {formatTime(entry.at)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    {entry.durationMin != null ? <span>{entry.durationMin} мин</span> : null}
                    {entry.orgasm ? <span className="text-primary">оргазм</span> : null}
                    {entry.porn ? <span className="text-text-2">порно</span> : null}
                    {entry.regret ? <span className="text-warning">сожаление</span> : null}
                  </span>
                  {entry.triggers.length > 0 ? (
                    <span className="mt-1 block meta text-text-3">
                      {entry.triggers.map((trigger) => TRIGGER_LABELS[trigger]).join(' · ')}
                    </span>
                  ) : null}
                  {entry.note ? (
                    <span className="mt-1 block truncate meta text-text-3">
                      {entry.note}
                    </span>
                  ) : null}
                </span>
                <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-text-2" aria-hidden />
              </button>
            ))}
          </section>
        ))}
      </div>

      {editing ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
        >
          <DialogContent variant="sheet">
            <DialogHeader>
              <DialogTitle>Изменить запись</DialogTitle>
              <DialogDescription>
                {formatDayLong(editing.localDate)}, {formatTime(editing.at)}
              </DialogDescription>
            </DialogHeader>
            <EntryForm
              initial={editing}
              submitLabel="Сохранить"
              onSubmit={(entry) => {
                updateEntry(entry.id, entry);
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
            <Button
              type="button"
              variant="destructive"
              className="mt-2 w-full"
              onClick={() => {
                deleteEntry(editing.id);
                setDeleted(editing);
                setEditing(null);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Удалить запись
            </Button>
          </DialogContent>
        </Dialog>
      ) : null}

      {deleted ? (
        <div className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md">
          <Card className="flex items-center justify-between gap-3 p-3">
            <span className="text-sm">Запись удалена</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                restoreEntry(deleted);
                setDeleted(null);
              }}
            >
              Вернуть
            </Button>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
