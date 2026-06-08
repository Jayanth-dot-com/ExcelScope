/**
 * ParentPane.tsx
 * Left-side collapsible pane for selecting one or more "parent" columns and values.
 *
 * UX logic:
 *  1. User adds any number of parent columns via the column picker.
 *  2. Each parent column shows its unique values as clickable rows.
 *  3. Clicking a value toggles it in/out of the multi-select for that column.
 *  4. All active parent selections are ANDed together to filter the main grid.
 *  5. Individual columns or specific values can be cleared independently.
 *  6. Pane can be collapsed to a thin icon rail.
 */

import React, { useState, useMemo, useId } from 'react';
import { ColumnData, ParentConfig, ParentEntry } from '../types/index.d';

interface ParentPaneProps {
  columns: ColumnData[];
  rawRows: (string | null)[][];
  parentConfig: ParentConfig;
  onParentChange: (config: ParentConfig) => void;
  gridSelections: Record<number, string | null>;
}

const EMPTY_CONFIG: ParentConfig = { entries: [] };

const ParentPane: React.FC<ParentPaneProps> = ({
  columns,
  rawRows,
  parentConfig,
  onParentChange,
  gridSelections,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [searches, setSearches] = useState<Record<number, string>>({});
  const [expandedCol, setExpandedCol] = useState<number | null>(null);
  const selectId = useId();

  const activeEntries = parentConfig.entries;
  const activeColIndices = new Set(activeEntries.map(e => e.colIndex));
  const hasAnyFilter = activeEntries.some(e => e.selectedValues.length > 0);

  // ── Add a new parent column ───────────────────────────────────────────────
  const handleAddColumn = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const idx = Number(e.target.value);
    if (idx < 0 || activeColIndices.has(idx)) return;
    const newEntry: ParentEntry = { colIndex: idx, selectedValues: [] };
    onParentChange({ entries: [...activeEntries, newEntry] });
    setExpandedCol(idx);
    // reset select to placeholder
    e.target.value = '-1';
  };

  // ── Remove a parent column entirely ──────────────────────────────────────
  const handleRemoveColumn = (colIndex: number) => {
    onParentChange({ entries: activeEntries.filter(e => e.colIndex !== colIndex) });
    setSearches(prev => { const next = { ...prev }; delete next[colIndex]; return next; });
    if (expandedCol === colIndex) {
      setExpandedCol(null);
    }
  };

  // ── Toggle a value for a specific parent column ───────────────────────────
  const handleValueClick = (colIndex: number, value: string) => {
    onParentChange({
      entries: activeEntries.map(e => {
        if (e.colIndex !== colIndex) return e;
        const already = e.selectedValues.includes(value);
        return {
          ...e,
          selectedValues: already
            ? e.selectedValues.filter(v => v !== value)
            : [...e.selectedValues, value],
        };
      }),
    });
  };

  // ── Clear all selected values for a column (keep column, clear values) ───
  const handleClearValues = (colIndex: number) => {
    onParentChange({
      entries: activeEntries.map(e =>
        e.colIndex === colIndex ? { ...e, selectedValues: [] } : e
      ),
    });
  };

  // ── Clear all parent filters entirely ────────────────────────────────────
  const handleClearAll = () => {
    onParentChange(EMPTY_CONFIG);
    setSearches({});
  };

  // ── Per-entry value counts ────────────────────────────────────────────────
  // For each parent column, counts are filtered by all OTHER parent selections
  // and all grid selections (excluding that column).
  const entryValueCounts = useMemo(() => {
    return activeEntries.map(entry => {
      const { colIndex } = entry;

      // Build combined filter: other parent entries that have selected values
      const otherParentFilters = activeEntries
        .filter(e => e.colIndex !== colIndex && e.selectedValues.length > 0);

      // Grid selections excluding the parent column itself
      const relevantGridSelections = Object.entries(gridSelections)
        .filter(([ki]) => Number(ki) !== colIndex);

      const counts = new Map<string, number>();
      for (const row of rawRows) {
        // Check other parent filters
        const passesParents = otherParentFilters.every(e =>
          e.selectedValues.includes(row[e.colIndex] ?? '')
        );
        if (!passesParents) continue;

        // Check grid selections
        const passesGrid = relevantGridSelections.every(([ki, val]) => {
          if (val == null) return true;
          return row[Number(ki)] === val;
        });
        if (!passesGrid) continue;

        const cell = row[colIndex];
        if (cell === null) continue;
        counts.set(cell, (counts.get(cell) ?? 0) + 1);
      }

      const items = Array.from(counts.entries())
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

      return { colIndex, items };
    });
  }, [activeEntries, rawRows, gridSelections]);

  // ── Collapsed state ───────────────────────────────────────────────────────
  if (collapsed) {
    return (
      <aside className="parent-pane parent-pane--collapsed" aria-label="Parent filter pane (collapsed)">
        <button
          className="parent-pane__expand-btn"
          onClick={() => setCollapsed(false)}
          aria-label="Expand parent filter pane"
          title="Expand"
          type="button"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {hasAnyFilter && (
          <div className="parent-pane__collapsed-indicator" aria-label="Parent filter active">
            <span className="parent-pane__collapsed-dot" />
          </div>
        )}

        <div className="parent-pane__collapsed-label" aria-hidden="true">
          {activeEntries.length > 0
            ? activeEntries.map(e => columns[e.colIndex]?.name).join(', ')
            : 'Parent'}
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`parent-pane${hasAnyFilter ? ' parent-pane--active' : ''}`}
      aria-label="Parent filter pane"
    >
      {/* ── Pane header ─────────────────────────────────────── */}
      <div className="parent-pane__header">
        <div className="parent-pane__header-top">
          <div className="parent-pane__header-title">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                 aria-hidden="true">
              <circle cx="12" cy="5" r="3"/>
              <line x1="12" y1="8" x2="12" y2="21"/>
              <line x1="5" y1="14" x2="12" y2="21"/>
              <line x1="19" y1="14" x2="12" y2="21"/>
            </svg>
            Parent Columns
            {activeEntries.length > 0 && (
              <span className="parent-pane__count-badge">{activeEntries.length}</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            {hasAnyFilter && (
              <button
                className="parent-pane__collapse-btn"
                onClick={handleClearAll}
                aria-label="Clear all parent filters"
                title="Clear all filters"
                type="button"
                style={{ fontSize: '11px' }}
              >
                ✕
              </button>
            )}
            <button
              className="parent-pane__collapse-btn"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse parent filter pane"
              title="Collapse"
              type="button"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Column adder */}
        <div className="parent-pane__select-wrap">
          <label className="sr-only" htmlFor={`${selectId}-col`}>
            Add parent column
          </label>
          <select
            id={`${selectId}-col`}
            className="parent-pane__select"
            defaultValue="-1"
            onChange={handleAddColumn}
            aria-label="Add a column as a parent filter"
          >
            <option value="-1">+ add parent column…</option>
            {columns.map((col, i) => (
              !activeColIndices.has(i) && (
                <option key={i} value={i}>{col.name}</option>
              )
            ))}
          </select>
        </div>
      </div>

      {/* ── Per-column panels ────────────────────────────────── */}
      {activeEntries.length === 0 ? (
        <div className="parent-pane__placeholder">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M9 3v18M3 9h6M3 15h6"/>
          </svg>
          <p>Add one or more columns above to use as parent filters.</p>
          <p>Selected values will cascade-filter all column panels.</p>
        </div>
      ) : (
        <div className="parent-pane__body">
          {activeEntries.map((entry) => {
            const { colIndex, selectedValues } = entry;
            const col = columns[colIndex];
            const countData = entryValueCounts.find(e => e.colIndex === colIndex);
            const allItems = countData?.items ?? [];
            const search = searches[colIndex] ?? '';
            const filteredItems = search.trim()
              ? allItems.filter(i => i.value.toLowerCase().includes(search.trim().toLowerCase()))
              : allItems;
            const maxCount = filteredItems.reduce((m, e) => Math.max(m, e.count), 1);

            return (
              <div key={colIndex} className="parent-pane__entry">
                {/* Entry header */}
                <div
  className="parent-pane__entry-header"
  onClick={() =>
    setExpandedCol(
      expandedCol === colIndex ? null : colIndex
    )
  }
  style={{ cursor: 'pointer' }}
>
                  <span className="parent-pane__entry-name" title={col?.name}>{col?.name}</span>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {selectedValues.length > 0 && (
                      <button
                        className="parent-pane__entry-clear"
                        onClick={(e) => {
  e.stopPropagation();
  handleClearValues(colIndex);
}}
                        title={`Clear selections for ${col?.name}`}
                        type="button"
                        aria-label={`Clear ${selectedValues.length} selection(s) in ${col?.name}`}
                      >
                        {selectedValues.length} ✕
                      </button>
                    )}
                    <button
                      className="parent-pane__entry-remove"
                      onClick={(e) => {
  e.stopPropagation();
  handleRemoveColumn(colIndex);
}}
                      title={`Remove ${col?.name} as parent`}
                      type="button"
                      aria-label={`Remove ${col?.name} from parent filters`}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
                           stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {expandedCol === colIndex && (
  <>
    {/* Search */}
    <div className="parent-pane__search-wrap">
      <svg
        className="parent-pane__search-icon"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>

      <input
        type="search"
        className="parent-pane__search"
        placeholder="Search values..."
        value={search}
        onChange={e =>
          setSearches(prev => ({
            ...prev,
            [colIndex]: e.target.value
          }))
        }
        aria-label={`Search values in ${col?.name}`}
      />
    </div>

    {/* Stats */}
    <div className="parent-pane__value-meta" aria-live="polite">
      {filteredItems.length} value{filteredItems.length !== 1 ? 's' : ''}
      {search.trim() ? ` matching "${search}"` : ''}
      {selectedValues.length > 0 && (
        <span className="parent-pane__selected-count">
          &nbsp;· {selectedValues.length} selected
        </span>
      )}
    </div>

    {/* Value list */}
    {filteredItems.length === 0 ? (
      <p className="parent-pane__empty">No values found.</p>
    ) : (
      <ul
        className="parent-pane__list"
        role="listbox"
        aria-label={`Values of ${col?.name}`}
        aria-multiselectable="true"
      >
        {filteredItems.map(({ value, count }) => {
          const barPct = Math.round((count / maxCount) * 100);
          const isActive = selectedValues.includes(value);

          return (
            <li
              key={value}
              className={`parent-pane__item${
                isActive ? ' parent-pane__item--active' : ''
              }`}
              role="option"
              aria-selected={isActive}
              tabIndex={0}
              onClick={() => handleValueClick(colIndex, value)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleValueClick(colIndex, value);
                }
              }}
              title={
                isActive
                  ? `Deselect: ${value}`
                  : `Add to filter: ${value}`
              }
            >
              <span
                className="parent-pane__item-bar"
                style={{ width: `${barPct}%` }}
                aria-hidden="true"
              />
              {isActive && (
                <span
                  className="parent-pane__item-dot"
                  aria-hidden="true"
                />
              )}

              <span
                className="parent-pane__item-value"
                title={value}
              >
                {value}
              </span>

              <span
                className="parent-pane__item-count"
                aria-label={`${count} rows`}
              >
                {count.toLocaleString()}
              </span>
            </li>
          );
        })}
      </ul>
    )}
  </>
)}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
export default ParentPane;
