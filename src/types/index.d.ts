// ─── Core data types ──────────────────────────────────────────────────────────

/** A single column's parsed data */
export interface ColumnData {
  name: string;
  valueCounts: Map<string, number>;
  totalCells: number;
}

/** The full parsed result from one Excel sheet */
export interface ParsedSheet {
  sheetName: string;
  columns: ColumnData[];
  rowCount: number;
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
 */
export type SelectionMap = Record<number, string | null>;

/**
 * A single parent column entry: one column + its selected values (multi-select).
 */
export interface ParentEntry {
  colIndex: number;
  selectedValues: string[]; // empty = all values (no filter)
}

/**
 * Multi-parent config: an ordered list of parent column entries.
 * Any number of columns can be designated as parents.
 */
export interface ParentConfig {
  entries: ParentEntry[];
}
