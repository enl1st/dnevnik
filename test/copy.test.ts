import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCIENCE } from '../lib/copy';
import { FORBIDDEN } from './forbidden';

const ROOT = process.cwd();
const DIRS = ['app', 'components', 'lib', 'store'];
const SINGLE_FILES = ['public/sw.js'];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|js)$/.test(name)) out.push(full);
  }
  return out;
}

describe('копирайт интерфейса', () => {
  it('ни в одном исходнике нет запрещённых слов', () => {
    const files = [...DIRS.flatMap((dir) => walk(join(ROOT, dir))), ...SINGLE_FILES.map((f) => join(ROOT, f))];
    const problems: string[] = [];

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const rule of FORBIDDEN) {
        rule.pattern.lastIndex = 0;
        const match = rule.pattern.exec(text);
        if (match) {
          problems.push(`${file.replace(ROOT, '')}: «${match[0]}» (${rule.label})`);
        }
      }
    }

    expect(problems).toEqual([]);
  });

  it('страница «Откуда цифры» содержит тезисы с источниками', () => {
    expect(SCIENCE.length).toBeGreaterThanOrEqual(7);
    for (const item of SCIENCE) {
      expect(item.title.length).toBeGreaterThan(10);
      expect(item.body.length).toBeGreaterThan(60);
      expect(item.source.length).toBeGreaterThan(5);
      expect(['высокая', 'средняя', 'низкая']).toContain(item.level);
    }
  });
});
