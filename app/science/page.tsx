import Link from 'next/link';
import { SCIENCE, DISCLAIMER_MEDICAL, DISCLAIMER_GDPR, type EvidenceLevel } from '@/lib/copy';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

const LEVEL_TONE: Record<EvidenceLevel, 'good' | 'warn' | 'danger'> = {
  высокая: 'good',
  средняя: 'warn',
  низкая: 'danger',
};

export const metadata = {
  title: 'Откуда цифры',
};

export default function SciencePage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Откуда цифры</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Каждый тезис — с уровнем доказательности. Уровень «низкая» значит «данных мало», а не
          «наоборот».
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {SCIENCE.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-sm font-medium">{item.title}</h2>
              <Badge tone={LEVEL_TONE[item.level]} className="shrink-0">
                {item.level}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{item.body}</p>
            <p className="mt-3 text-xs text-muted-foreground/80">Источник: {item.source}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-medium">Дисклеймеры</h2>
        <p className="mt-2 text-sm text-muted-foreground">{DISCLAIMER_MEDICAL}</p>
        <p className="mt-2 text-sm text-muted-foreground">{DISCLAIMER_GDPR}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          Модель угроз описана честно: PIN защищает от человека, взявшего телефон, но не от
          судебной экспертизы устройства.
        </p>
      </Card>

      <p className="text-xs text-muted-foreground">
        <Link href="/today/" className="underline underline-offset-4">
          Назад к дневнику
        </Link>
      </p>
    </div>
  );
}
