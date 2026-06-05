/**
 * ColumnTabs.tsx
 * Renders the expanded tab content for a column panel.
 * Shows unique values with their counts; supports 4 sort orders.
 *
 * NEW: each row is now clickable.
 *   - Clicking a value calls onSelect(value) → sets it as the active filter.
 *   - Clicking the already-selected value calls onSelect(null) → clears filter.
 *   - The selected row gets a distinct highlight style.
 *   - Empty-state message handles the "filtered to zero" case.
 */

import React, { useState, useMemo, useId } from 'react';
import { ColumnData, SortOrder, ValueCount } from '../types/index.d';
import { formatCount } from '../utils/formatValue';

interface ColumnTabsProps {
  column: ColumnData;
  onClose: () => void;
  selectedValue: string | null;
  onSelect: (value: string | null) => void;
}

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'count-desc', label: 'Most common' },
  { value: 'count-asc',  label: 'Least common' },
  { value: 'alpha-asc',  label: 'A → Z' },
  { value: 'alpha-desc', label: 'Z → A' },
];

function sortValues(entries: ValueCount[], order: SortOrder): ValueCount[] {
  return [...entries].sort((a, b) => {
    switch (order) {
      case 'count-desc': return b.count - a.count || a.value.localeCompare(b.value);
      case 'count-asc':  return a.count - b.count || a.value.localeCompare(b.value);
      case 'alpha-asc':  return a.value.localeCompare(b.value);
      case 'alpha-desc': return b.value.localeCompare(a.value);
      default:           return 0;
    }
  });
}

const ColumnTabs: React.FC<ColumnTabsProps> = ({ column, onClose, selectedValue, onSelect }) => {
  const [sortOrder, setSortOrder] = useState<SortOrder>('count-desc');
  const [search, setSearch]       = useState('');
  const selectId = useId();

  const entries = useMemo<ValueCount[]>(() => {
    const raw: ValueCount[] = Array.from(column.valueCounts.entries()).map(
      ([value, count]) => ({ value, count })
    );
    const sorted = sortValues(raw, sortOrder);
    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter(e => e.value.toLowerCase().includes(q));
  }, [column.valueCounts, sortOrder, search]);

  const uniqueCount  = column.valueCounts.size;
  const filteredNote = search.trim()
    ? `${entries.length} of ${uniqueCount} unique values`
    : `${uniqueCount} unique value${uniqueCount !== 1 ? 's' : ''} · ${column.totalCells} cells`;

  const handleRowClick = (value: string) => {
    // Toggle: clicking the active value clears it
    onSelect(selectedValue === value ? null : value);
  };

  const handleRowKey = (e: React.KeyboardEvent, value: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleRowClick(value);
    }
  };

  return (
    <div className="col-tabs" role="region" aria-label={`Value counts for ${column.name}`}>

      {/* ── Toolbar ─────────────────────────────────────── */}
      <div className="col-tabs__toolbar">
        <div className="col-tabs__stats" aria-live="polite" aria-atomic="true">
          {filteredNote}
          {selectedValue && (
            <span className="col-tabs__active-hint" aria-live="polite">
              · <strong>{selectedValue}</strong> selected
            </span>
          )}
        </div>

        <div className="col-tabs__controls">
          <label className="sr-only" htmlFor={`${selectId}-search`}>
            Filter values in {column.name}
          </label>
          <input
            id={`${selectId}-search`}
            type="search"
            className="col-tabs__search"
            placeholder="Filter values…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label={`Filter values in ${column.name}`}
          />

          <label className="sr-only" htmlFor={`${selectId}-sort`}>
            Sort order for {column.name}
          </label>
          <select
            id={`${selectId}-sort`}
            className="col-tabs__sort"
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value as SortOrder)}
            aria-label={`Sort values in ${column.name}`}
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <button
            className="col-tabs__close"
            onClick={onClose}
            aria-label={`Close ${column.name} panel`}
            type="button"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Click-to-filter hint ─────────────────────────── */}
      <p className="col-tabs__hint" aria-live="polite">
        {selectedValue
          ? <>Filtering downstream columns by <strong>{selectedValue}</strong>. Click to deselect.</>
          : 'Click any value to filter all columns to its right.'
        }
      </p>

      {/* ── Value list ──────────────────────────────────── */}
      {entries.length === 0 ? (
        <p className="col-tabs__empty">
          {uniqueCount === 0
            ? 'No non-empty values in this filtered view.'
            : search.trim()
              ? 'No values match your filter.'
              : 'No non-empty values found.'}
        </p>
      ) : (
        <ul
          className="col-tabs__list"
          role="listbox"
          aria-label={`Values in ${column.name} — click to filter`}
          aria-multiselectable="false"
        >
          {entries.map(({ value, count }) => {
            const maxCount = entries.reduce((m, e) => Math.max(m, e.count), 1);
            const barPct   = Math.round((count / maxCount) * 100);
            const isActive = selectedValue === value;

            return (
              <li
                key={value}
                className={`col-tabs__item col-tabs__item--clickable ${isActive ? 'col-tabs__item--active' : ''}`}
                role="option"
                aria-selected={isActive}
                tabIndex={0}
                onClick={() => handleRowClick(value)}
                onKeyDown={e => handleRowKey(e, value)}
                title={isActive ? `Click to remove filter: ${value}` : `Click to filter by: ${value}`}
              >
                {/* Progress bar background */}
                <span
                  className="col-tabs__bar"
                  style={{ width: `${barPct}%` }}
                  aria-hidden="true"
                />
                {/* Selection indicator dot */}
                {isActive && (
                  <span className="col-tabs__selected-dot" aria-hidden="true" />
                )}
                <span className="col-tabs__value" title={value}>{value}</span>
                <span className="col-tabs__sep" aria-hidden="true">—</span>
                <span
                  className="col-tabs__count"
                  aria-label={`${count} occurrence${count !== 1 ? 's' : ''}`}
                >
                  {formatCount(count)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default ColumnTabs;
