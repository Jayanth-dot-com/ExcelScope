// ─── Core data types ──────────────────────────────────────────────────────────

/** A single column's parsed data */
export interface ColumnData {
  /** The column header name (from first row) */
  name: string;
  /** Map from string-coerced cell value → count of occurrences */
  valueCounts: Map<string, number>;
  /** Total non-empty cells in this column */
  totalCells: number;
}

/** The full parsed result from one Excel sheet */
export interface ParsedSheet {
  /** Sheet name */
  sheetName: string;
  /** Ordered array of columns */
  columns: ColumnData[];
  /** Total data rows (excluding header) */
  rowCount: number;
  /**
   * Raw rows (excluding header) — needed so downstream columns
   * can re-filter their value counts based on active selections.
   * Each row is an array of string | null values aligned to columns[].
   */
  rawRows: (string | null)[][];
}

/** A value-count pair for display */
export interface ValueCount {
  value: string;
  count: number;
}

/** Sort options for the value list */
export type SortOrder = 'count-desc' | 'count-asc' | 'alpha-asc' | 'alpha-desc';

/**
 * Global selection state: maps column index → selected value (or null = no selection).
 * Stored in App and passed down so every panel knows the full picture.
 */
export type SelectionMap = Record<number, string | null>;
