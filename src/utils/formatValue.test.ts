import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { formatCount, formatValue } from './formatValue';

describe('formatValue', () => {
  it('treats empty cells as missing', () => {
    for (const empty of [null, undefined, '', '   ']) expect(formatValue(empty)).toBeNull();
  });

  it('formats text, numbers, booleans and dates', () => {
    expect(formatValue('  Chennai ')).toBe('Chennai');
    expect(formatValue(1200)).toBe('1200');
    expect(formatValue(2.5)).toBe('2.5');
    expect(formatValue(0)).toBe('0');
    expect(formatValue(true)).toBe('TRUE');
    expect(formatValue(new Date(2026, 5, 8))).toBe('08/06/2026');
  });

  it('shortens large counts', () => {
    expect([999, 1500, 2_000_000].map(formatCount)).toEqual(['999', '1.5k', '2.0M']);
  });
});

describe('SheetJS', () => {
  it.each(['xlsx', 'biff8'] as const)('reads back a %s file', (bookType) => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['City'], ['Chennai']]), 'Sheet1');
    const file = XLSX.write(book, { type: 'array', bookType });
    const read = XLSX.read(file, { type: 'array', cellDates: true });
    expect(XLSX.utils.sheet_to_json(read.Sheets.Sheet1, { header: 1 })).toEqual([['City'], ['Chennai']]);
  });
});
