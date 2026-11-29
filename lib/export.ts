import type { Entry, Vault } from './types';
import { formatTime } from './format';

export function downloadFile(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function vaultToJson(vault: Vault): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      note: 'Незашифрованная копия. Храни осторожно.',
      vault,
    },
    null,
    2,
  );
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\n;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function entriesToCsv(entries: Entry[]): string {
  const header = [
    'id',
    'date',
    'time',
    'local_date',
    'duration_min',
    'orgasm',
    'mood_before',
    'mood_after',
    'stress',
    'sleep_hours',
    'porn',
    'triggers',
    'partner',
    'regret',
    'note',
  ];
  const rows = [...entries]
    .sort((a, b) => a.at - b.at)
    .map((e) =>
      [
        e.id,
        new Date(e.at).toISOString().slice(0, 10),
        formatTime(e.at),
        e.localDate,
        e.durationMin ?? '',
        e.orgasm ? 1 : 0,
        e.moodBefore ?? '',
        e.moodAfter ?? '',
        e.stress ?? '',
        e.sleepHours ?? '',
        e.porn == null ? '' : e.porn ? 1 : 0,
        e.triggers.join('|'),
        e.partner ?? '',
        e.regret ? 1 : 0,
        e.note ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  return `\uFEFF${[header.join(','), ...rows].join('\n')}`;
}

export function exportName(prefix: string, ext: string): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate(),
  ).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(
    2,
    '0',
  )}`;
  return `${prefix}-${stamp}.${ext}`;
}
