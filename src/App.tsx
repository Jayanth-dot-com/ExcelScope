/**
 * App.tsx
 * Root application component.
 * Orchestrates file import, state management, and dashboard rendering.
 *
 * KEY CHANGE: Holds `selections` (SelectionMap) at the top level.
 * Each ColumnPanel receives:
 *   - its own filtered valueCounts (derived from rawRows + upstream selections)
 *   - the currently selected value for that column
 *   - a callback to update the selection
 *
 * When column N selection changes, all columns > N have their selection cleared
 * (because their item set may have changed completely).
 */

import React, { useState, useMemo, useCallback } from 'react';
import './styles/App.css';
import ImportButton from './components/ImportButton';
import ColumnPanel  from './components/ColumnPanel';
import { useExcel } from './hooks/useExcel';
import { SelectionMap } from './types/index.d';

const App: React.FC = () => {
  const { parsedSheet, isLoading, error, fileName, parseFile, reset } = useExcel();

  // ── Selection state: colIndex → selected value | null ───────────────────
  const [selections, setSelections] = useState<SelectionMap>({});

  // Reset selections whenever a new file is loaded
  const handleFile = useCallback(async (file: File) => {
    setSelections({});
    await parseFile(file);
  }, [parseFile]);

  // Update selection for column `colIndex`, clear all downstream selections
  const handleSelect = useCallback((colIndex: number, value: string | null) => {
    setSelections(prev => {
      const next: SelectionMap = {};
      // Keep all selections for columns BEFORE this one
      for (let i = 0; i < colIndex; i++) {
        if (prev[i] != null) next[i] = prev[i];
      }
      // Set (or clear) this column's selection
      if (value !== null) next[colIndex] = value;
      // Columns after colIndex are intentionally dropped (cleared)
      return next;
    });
  }, []);

  // ── Derive per-column filtered valueCounts ───────────────────────────────
  // For column N, only count rows that satisfy ALL selections for columns 0..N-1.
  const filteredColumns = useMemo(() => {
    if (!parsedSheet) return [];

    return parsedSheet.columns.map((col, colIndex) => {
      // Build the subset of rows that match every upstream selection
      const matchingRows = parsedSheet.rawRows.filter(row => {
        for (let i = 0; i < colIndex; i++) {
          const sel = selections[i];
          if (sel != null && row[i] !== sel) return false;
        }
        return true;
      });

      // Recompute valueCounts for this column over the filtered rows
      const valueCounts = new Map<string, number>();
      let totalCells = 0;
      for (const row of matchingRows) {
        const val = row[colIndex];
        if (val === null) continue;
        totalCells++;
        valueCounts.set(val, (valueCounts.get(val) ?? 0) + 1);
      }

      return { ...col, valueCounts, totalCells };
    });
  }, [parsedSheet, selections]);

  // ── Render states ────────────────────────────────────────────────────────
  const renderContent = () => {
    if (isLoading) return <LoadingView />;
    if (error)     return <ErrorView message={error} onRetry={reset} />;
    if (parsedSheet) {
      return (
        <main className="app-dashboard" aria-label="Column analysis dashboard">
          <div className="dashboard-header">
            <div>
              <h1 className="dashboard-header__title">{parsedSheet.sheetName}</h1>
              <p className="dashboard-header__sub">{fileName}</p>
            </div>
            <div className="dashboard-header__summary" role="group" aria-label="File statistics">
              <div className="dashboard-stat">
                <span className="dashboard-stat__value">{parsedSheet.columns.length}</span>
                <span className="dashboard-stat__label">Columns</span>
              </div>
              <div className="dashboard-stat">
                <span className="dashboard-stat__value">{parsedSheet.rowCount.toLocaleString()}</span>
                <span className="dashboard-stat__label">Rows</span>
              </div>
              {/* Show how many active filters are applied */}
              {Object.values(selections).filter(v => v != null).length > 0 && (
                <div className="dashboard-stat dashboard-stat--active">
                  <span className="dashboard-stat__value">
                    {Object.values(selections).filter(v => v != null).length}
                  </span>
                  <span className="dashboard-stat__label">Filter{Object.values(selections).filter(v => v != null).length !== 1 ? 's' : ''} active</span>
                </div>
              )}
            </div>
          </div>

          {/* Active filter breadcrumb strip */}
          {Object.keys(selections).length > 0 && (
            <div className="filter-strip" role="status" aria-label="Active filters">
              <span className="filter-strip__label">Filtered by:</span>
              {Object.entries(selections)
                .filter(([, v]) => v != null)
                .map(([idxStr, val]) => {
                  const idx = Number(idxStr);
                  return (
                    <button
                      key={idx}
                      className="filter-chip"
                      onClick={() => handleSelect(idx, null)}
                      aria-label={`Remove filter: ${parsedSheet.columns[idx]?.name} = ${val}`}
                      title="Click to remove this filter"
                      type="button"
                    >
                      <span className="filter-chip__col">{parsedSheet.columns[idx]?.name}</span>
                      <span className="filter-chip__eq" aria-hidden="true">=</span>
                      <span className="filter-chip__val">{val}</span>
                      <span className="filter-chip__x" aria-hidden="true">✕</span>
                    </button>
                  );
                })}
              <button
                className="filter-strip__clear"
                onClick={() => setSelections({})}
                type="button"
                aria-label="Clear all filters"
              >
                Clear all
              </button>
            </div>
          )}

          <section
            className="columns-grid"
            aria-label={`${parsedSheet.columns.length} column panels`}
          >
            {filteredColumns.map((col, i) => (
              <ColumnPanel
                key={`${col.name}-${i}`}
                column={col}
                index={i}
                selectedValue={selections[i] ?? null}
                onSelect={(val) => handleSelect(i, val)}
                hasUpstreamFilter={
                  Object.entries(selections).some(([ki, v]) => Number(ki) < i && v != null)
                }
              />
            ))}
          </section>
        </main>
      );
    }

    return <HeroView onFile={handleFile} />;
  };

  return (
    <div className="app">
      <header className="app-topbar" role="banner">
        <div className="app-topbar__brand">
          <div className="app-topbar__brand-icon" aria-hidden="true">⊞</div>
          Excel Virtualization Tool
        </div>
        <div className="app-topbar__actions">
          {fileName && (
            <span className="app-topbar__file-info" title={fileName} aria-label={`Current file: ${fileName}`}>
              {fileName}
            </span>
          )}
          {(parsedSheet || error) && (
            <ImportButton
              onFile={handleFile}
              disabled={isLoading}
              label={parsedSheet ? 'Import new file' : 'Import Excel file'}
            />
          )}
        </div>
      </header>

      {renderContent()}
    </div>
  );
};

// ── Sub-views ─────────────────────────────────────────────────────────────────

const HeroView: React.FC<{ onFile: (f: File) => void }> = ({ onFile }) => (
  <main className="app-hero" aria-label="Welcome screen">
    <div className="app-hero__icon" aria-hidden="true">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2"/>
        <path d="M3 9h18M9 21V9"/>
      </svg>
    </div>
    <h1 className="app-hero__title">Analyse any Excel spreadsheet, instantly</h1>
    <p className="app-hero__sub">
      Import a <code>.xlsx</code> or <code>.xls</code> file to explore unique values
      and counts for every column — no server, no signup.
    </p>
    <div className="app-hero__import">
      <ImportButton onFile={onFile} label="Import Excel file" />
    </div>
    <p className="app-hero__formats" aria-label="Supported file formats">
      .xlsx · .xls · processed entirely in your browser
    </p>
  </main>
);

const LoadingView: React.FC = () => (
  <main className="app-loading" aria-live="polite" aria-label="Loading">
    <div className="app-loading__spinner" role="progressbar" aria-label="Parsing Excel file…" />
    <p>Parsing spreadsheet…</p>
  </main>
);

const ErrorView: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <main className="app-error" aria-live="assertive" aria-label="Error">
    <div className="app-error__box" role="alert">
      <h2 className="app-error__title">Could not parse file</h2>
      <p className="app-error__msg">{message}</p>
      <button className="app-error__retry" onClick={onRetry} type="button">Try again</button>
    </div>
  </main>
);

export default App;
