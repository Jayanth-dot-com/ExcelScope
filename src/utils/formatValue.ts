/**
 * formatValue.ts
 * Converts any raw Excel cell value to a clean display string.
 * Non-text values (numbers, booleans, dates) are stringified consistently.
 */

/**
 * Converts a raw cell value from SheetJS to a trimmed string.
 * Returns null for empty / null / undefined values so callers
 * can skip them cleanly.
 */
export function formatValue(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length === 0 ? null : trimmed;
  }

  if (typeof raw === 'number') {
    // Avoid scientific notation for large-ish integers
    return Number.isInteger(raw) ? String(raw) : raw.toFixed(4).replace(/\.?0+$/, '');
  }

  if (typeof raw === 'boolean') {
    return raw ? 'TRUE' : 'FALSE';
  }

  // Date objects (SheetJS can return these when cellDates: true)
  if (raw instanceof Date) {
    return raw.toLocaleDateString('en-GB'); // DD/MM/YYYY
  }

  // Fallback: coerce to string
  const str = String(raw).trim();
  return str.length === 0 ? null : str;
}

/**
 * Formats a count as a display badge label.
 * e.g. 12 → "12"
 */
export function formatCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}
