/**
 * Запрещённые формулировки в интерфейсе.
 * Ловим слова, а не смысл: смысловые проверки — в тестах инсайтов.
 */
export interface ForbiddenRule {
  label: string;
  pattern: RegExp;
}

export const FORBIDDEN: ForbiddenRule[] = [
  { label: 'норма', pattern: /(?<![а-яё])норм(а|ы|е|у|ой|ам|ами|ах)(?![а-яё])/giu },
  { label: 'недобор', pattern: /(?<![а-яё])недобор[а-яё]*/giu },
  { label: 'перебор', pattern: /(?<![а-яё])перебор[а-яё]*/giu },
  { label: 'срыв', pattern: /(?<![а-яё])срыв[а-яё]*/giu },
  { label: 'чистота', pattern: /(?<![а-яё])чистот[а-яё]*/giu },
  { label: 'грех', pattern: /(?<![а-яё])грех[а-яё]*/giu },
  { label: 'streak', pattern: /streak/giu },
  { label: 'no fap', pattern: /no[\s-]?fap/giu },
  { label: 'тестостерон', pattern: /тестостерон[а-яё]*/giu },
  { label: 'польза для здоровья', pattern: /полезн[а-яё]*\s+для\s+здоровья/giu },
];

export function findForbidden(text: string): Array<{ label: string; match: string }> {
  const found: Array<{ label: string; match: string }> = [];
  for (const rule of FORBIDDEN) {
    rule.pattern.lastIndex = 0;
    const match = rule.pattern.exec(text);
    if (match) found.push({ label: rule.label, match: match[0] });
  }
  return found;
}
