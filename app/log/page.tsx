'use client';

import { useRouter } from 'next/navigation';
import type { Entry } from '@/lib/types';
import { useVault } from '@/store/vault';
import { EntryForm } from '@/components/entry-form';

export default function LogPage() {
  const router = useRouter();
  const addEntry = useVault((s) => s.addEntry);

  const save = (entry: Entry) => {
    addEntry(entry);
    router.push('/today/');
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Новая запись</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Время уже стоит текущее. Остальное — по желанию: чем меньше трения, тем честнее данные.
        </p>
      </div>
      <EntryForm onSubmit={save} submitLabel="Сохранить запись" />
    </div>
  );
}
