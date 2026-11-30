import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DigitsHighlightProps {
  /** Форматированный номер, например «+7 925 777-77-77». */
  text: string;
  /** Цифры для подсветки; всё нецифровое игнорируется. */
  query?: string;
  /** `contains` — совпадения в любом месте, `suffix` — только последние цифры. */
  mode?: 'contains' | 'suffix';
  className?: string;
  markClassName?: string;
}

/**
 * Подсвечивает совпавшие цифры внутри номера, сохраняя форматирование
 * (пробелы и дефисы внутри совпадения тоже попадают в подсветку).
 */
export function DigitsHighlight({
  text,
  query = '',
  mode = 'contains',
  className,
  markClassName,
}: DigitsHighlightProps) {
  const needle = query.replace(/\D/g, '');
  if (!needle) return <span className={className}>{text}</span>;

  const digitPositions: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    if (/\d/.test(text[index] ?? '')) digitPositions.push(index);
  }
  if (digitPositions.length === 0) return <span className={className}>{text}</span>;

  const digits = digitPositions.map((position) => text[position]).join('');
  const markedOrdinals = new Set<number>();

  if (mode === 'suffix') {
    const from = Math.max(0, digits.length - needle.length);
    for (let ordinal = from; ordinal < digits.length; ordinal += 1) {
      markedOrdinals.add(ordinal);
    }
  } else {
    for (let start = 0; start + needle.length <= digits.length; start += 1) {
      if (digits.startsWith(needle, start)) {
        for (let offset = 0; offset < needle.length; offset += 1) {
          markedOrdinals.add(start + offset);
        }
      }
    }
  }

  if (markedOrdinals.size === 0) return <span className={className}>{text}</span>;

  // Собираем непрерывные группы цифр, чтобы подсветка включала разделители.
  const runs: Array<{ from: number; to: number }> = [];
  const sorted = [...markedOrdinals].sort((a, b) => a - b);
  for (const ordinal of sorted) {
    const last = runs[runs.length - 1];
    if (last && ordinal === last.to + 1) {
      last.to = ordinal;
    } else {
      runs.push({ from: ordinal, to: ordinal });
    }
  }

  const markedChars = new Set<number>();
  for (const run of runs) {
    const fromChar = digitPositions[run.from] ?? 0;
    const toChar = digitPositions[run.to] ?? fromChar;
    for (let char = fromChar; char <= toChar; char += 1) markedChars.add(char);
  }

  const parts: ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const marked = markedChars.has(cursor);
    let end = cursor;
    while (end < text.length && markedChars.has(end) === marked) end += 1;
    const chunk = text.slice(cursor, end);
    if (marked) {
      parts.push(
        <mark
          key={`mark-${cursor}`}
          className={cn(
            'rounded-[5px] bg-accent-tint px-[1px] text-accent-deeper',
            markClassName,
          )}
        >
          {chunk}
        </mark>,
      );
    } else {
      parts.push(<Fragment key={`text-${cursor}`}>{chunk}</Fragment>);
    }
    cursor = end;
  }

  return <span className={className}>{parts}</span>;
}
