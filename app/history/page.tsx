'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import type { Entry } from '@/lib/types';
import { useVault } from '@/store/vault';
import { formatDayLong, formatTime, pluralRu } from '@/lib/format';
import { TRIGGER_LABELS } from '@/lib/copy';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 7000);
    return () => clearTimeout(timer);
  }, [deleted]);

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    const sorted = [...(vault?.entries ?? [])].sort((a, b) => b.at - a.at);
    for (const entry of sorted) {
      const list = map.get(entry.localDate) ?? [];
      list.push(entry);
      map.set(entry.localDate, list);
    }
    return [...map.entries()];
  }, [vault?.entries]);

  if (!vault) return null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">История</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {vault.entries.length} {pluralRu(vault.entries.length, 'запись', 'записи', 'записей')}. Любую
          можно изменить или удалить.
        </p>
      </div>

      {groups.length === 0 ? (
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Записей пока нет.</p>
          <Button asChild className="mt-3" size="sm">
            <Link href="/log/">Сделать первую</Link>
          </Button>
        </Card>
      ) : null}

      <div className="flex flex-col gap-5">
        {groups.map(([day, entries]) => (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {formatDayLong(day)}
            </h2>
            {entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setEditing(entry)}
                className="flex w-full items-start gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-accent"
              >
                <span className="w-12 shrink-0 pt-0.5 text-sm tabular text-muted-foreground">
                  {formatTime(entry.at)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    {entry.durationMin != null ? <span>{entry.durationMin} мин</span> : null}
                    {entry.orgasm ? <span className="text-primary">оргазм</span> : null}
                    {entry.porn ? <span className="text-muted-foreground">порно</span> : null}
                    {entry.regret ? <span className="text-amber-300">сожаление</span> : null}
                  </span>
                  {entry.triggers.length > 0 ? (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {entry.triggers.map((trigger) => TRIGGER_LABELS[trigger]).join(' · ')}
                    </span>
                  ) : null}
                  {entry.note ? (
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {entry.note}
                    </span>
                  ) : null}
                </span>
                <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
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
