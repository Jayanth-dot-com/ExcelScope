/**
 * useExcel.ts
 * Custom hook that handles Excel file selection, SheetJS parsing,
 * and per-column unique-value-count computation.
 */

import { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { ColumnData, ParsedSheet } from '../types/index.d';
import { formatValue } from '../utils/formatValue';

interface UseExcelReturn {
  parsedSheet: ParsedSheet | null;
  isLoading: boolean;
  error: string | null;
  fileName: string | null;
  parseFile: (file: File) => Promise<void>;
  reset: () => void;
}

export function useExcel(): UseExcelReturn {
  const [parsedSheet, setParsedSheet] = useState<ParsedSheet | null>(null);
  const [isLoading, setIsLoading]     = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [fileName, setFileName]       = useState<string | null>(null);

  const parseFile = useCallback(async (file: File): Promise<void> => {
    setIsLoading(true);
    setError(null);
    setParsedSheet(null);
    setFileName(file.name);

    try {
      const buffer   = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) throw new Error('The workbook contains no sheets.');

      const worksheet = workbook.Sheets[firstSheetName];

      const rawRows2d: unknown[][] = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: null,
        raw: false,
      });

      if (rawRows2d.length === 0) throw new Error('The first sheet is empty.');

      const headerRow = rawRows2d[0];
      const dataRows  = rawRows2d.slice(1);

      if (headerRow.length === 0) throw new Error('No column headers found in the first row.');

      // ── Build string[][] of clean values (null = empty) ───────────────────
      // This is stored once and used by downstream columns to re-filter.
      const rawRows: (string | null)[][] = dataRows.map(row =>
        headerRow.map((_, colIndex) => formatValue(row[colIndex]))
      );

      // ── Build per-column value-count maps (full dataset, unfiltered) ──────
      const columns: ColumnData[] = headerRow.map((rawHeader, colIndex) => {
        const name        = formatValue(rawHeader) ?? `Column ${colIndex + 1}`;
        const valueCounts = new Map<string, number>();
        let totalCells    = 0;

        for (const row of rawRows) {
          const str = row[colIndex];
          if (str === null) continue;
          totalCells++;
          valueCounts.set(str, (valueCounts.get(str) ?? 0) + 1);
        }

        return { name, valueCounts, totalCells };
      });

      setParsedSheet({ sheetName: firstSheetName, columns, rowCount: dataRows.length, rawRows });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error while parsing file.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setParsedSheet(null);
    setError(null);
    setFileName(null);
    setIsLoading(false);
  }, []);

  return { parsedSheet, isLoading, error, fileName, parseFile, reset };
}
