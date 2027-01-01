/**
 * App.tsx — Root component with multi-parent-pane + cascading column filters.
 *
 * State model:
 *   parentConfig  → list of parent columns, each with their selected values (multi-select)
 *   selections    → independent column-level filters in the main grid
 *
 * Filter precedence:
 *   1. parentConfig entries that have selectedValues filter rows globally (ANDed)
 *   2. grid selections then cascade left→right as before
 */

import React, { useState, useMemo, useCallback } from 'react';
import './styles/App.css';
import ImportButton from './components/ImportButton';
import ColumnPanel  from './components/ColumnPanel';
import ParentPane   from './components/ParentPane';
import { useExcel } from './hooks/useExcel';
import { SelectionMap, ParentConfig } from './types/index.d';

const EMPTY_PARENT_CONFIG: ParentConfig = { entries: [] };

const App: React.FC = () => {
  const { parsedSheet, isLoading, error, fileName, parseFile, reset } = useExcel();

  const [selections, setSelections]     = useState<SelectionMap>({});
  const [parentConfig, setParentConfig] = useState<ParentConfig>(EMPTY_PARENT_CONFIG);

  const handleFile = useCallback(async (file: File) => {
    setSelections({});
    setParentConfig(EMPTY_PARENT_CONFIG);
    await parseFile(file);
  }, [parseFile]);

  const handleSelect = useCallback((colIndex: number, value: string | null) => {
    setSelections(prev => {
      const next: SelectionMap = {};
      for (let i = 0; i < colIndex; i++) {
        if (prev[i] != null) next[i] = prev[i];
      }
      if (value !== null) next[colIndex] = value;
      return next;
    });
  }, []);

  const handleParentChange = useCallback((config: ParentConfig) => {
    setParentConfig(config);
    // Clear grid-level selections for any column that is now a parent column
    const parentIndices = new Set(config.entries.map(e => e.colIndex));
    if (parentIndices.size > 0) {
      setSelections(prev => {
        const next = { ...prev };
        for (const idx of parentIndices) delete next[idx];
        return next;
      });
    }
  }, []);

  // ── Rows pre-filtered by ALL parent selections (AND logic) ───────────────
  const parentFilteredRows = useMemo(() => {
    if (!parsedSheet) return [];
    const activeFilters = parentConfig.entries.filter(e => e.selectedValues.length > 0);
    if (activeFilters.length === 0) return parsedSheet.rawRows;
    return parsedSheet.rawRows.filter(row =>
      activeFilters.every(e => e.selectedValues.includes(row[e.colIndex] ?? ''))
    );
  }, [parsedSheet, parentConfig]);

  const parentColIndices = new Set(parentConfig.entries.map(e => e.colIndex));
  const hasAnyParentFilter = parentConfig.entries.some(e => e.selectedValues.length > 0);

  // ── Per-column filtered valueCounts (cascade on parentFilteredRows) ──────
  const filteredColumns = useMemo(() => {
    if (!parsedSheet) return [];
    return parsedSheet.columns.map((col, colIndex) => {
      const matchingRows = parentFilteredRows.filter(row => {
        for (let i = 0; i < colIndex; i++) {
          if (parentColIndices.has(i)) continue; // don't double-filter parent columns
          const sel = selections[i];
          if (sel != null && row[i] !== sel) return false;
        }
        return true;
      });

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
  }, [parsedSheet, parentFilteredRows, parentColIndices, selections]);

  const activeGridFilters = Object.values(selections).filter(v => v != null).length;

  // ── Render ───────────────────────────────────────────────────────────────
  const renderContent = () => {
    if (isLoading) return <LoadingView />;
    if (error)     return <ErrorView message={error} onRetry={reset} />;
    if (parsedSheet) {
      return (
        <div className="app-body">
          {/* ── Left parent pane ── */}
          <ParentPane
            columns={parsedSheet.columns}
            rawRows={parsedSheet.rawRows}
            parentConfig={parentConfig}
            onParentChange={handleParentChange}
            gridSelections={selections}
          />

          {/* ── Main dashboard ── */}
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
                  <span className="dashboard-stat__value">
                    {(hasAnyParentFilter ? parentFilteredRows.length : parsedSheet.rowCount).toLocaleString()}
                  </span>
                  <span className="dashboard-stat__label">
                    {hasAnyParentFilter ? 'Filtered rows' : 'Rows'}
                  </span>
                </div>
                {activeGridFilters > 0 && (
                  <div className="dashboard-stat dashboard-stat--active">
                    <span className="dashboard-stat__value">{activeGridFilters}</span>
                    <span className="dashboard-stat__label">
                      Filter{activeGridFilters !== 1 ? 's' : ''} active
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Parent filter banner */}
            {hasAnyParentFilter && (
              <div className="parent-banner" role="status" aria-label="Parent filters active">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="5" r="3"/>
                  <line x1="12" y1="8" x2="12" y2="21"/>
                  <line x1="5" y1="14" x2="12" y2="21"/>
                  <line x1="19" y1="14" x2="12" y2="21"/>
                </svg>
                <span>
                  Parent filter{parentConfig.entries.filter(e => e.selectedValues.length > 0).length > 1 ? 's' : ''}:&nbsp;
                  {parentConfig.entries
                    .filter(e => e.selectedValues.length > 0)
                    .map((e, i) => (
                      <React.Fragment key={e.colIndex}>
                        {i > 0 && <span style={{ opacity: 0.6 }}> &amp; </span>}
                        <strong>{parsedSheet.columns[e.colIndex]?.name}</strong>
                        &nbsp;=&nbsp;
                        <strong>{e.selectedValues.join(', ')}</strong>
                      </React.Fragment>
                    ))
                  }
                  &nbsp;·&nbsp;{parentFilteredRows.length.toLocaleString()} rows
                </span>
                <button
                  className="parent-banner__clear"
                  onClick={() => handleParentChange({ entries: parentConfig.entries.map(e => ({ ...e, selectedValues: [] })) })}
                  type="button"
                  aria-label="Clear all parent filters"
                >
                  Clear parent filters
                </button>
              </div>
            )}

            {/* Grid-level filter strip */}
            {activeGridFilters > 0 && (
              <div className="filter-strip" role="status" aria-label="Active column filters">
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
                  aria-label="Clear all column filters"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Column panels grid */}
            <section
              className="columns-grid"
              aria-label={`${parsedSheet.columns.length} column panels`}
            >
              {filteredColumns.map((col, i) => {
                const isParentCol = parentColIndices.has(i);
                const parentEntry = parentConfig.entries.find(e => e.colIndex === i);
                return (
                  <ColumnPanel
                    key={`${col.name}-${i}`}
                    column={col}
                    index={i}
                    selectedValue={selections[i] ?? null}
                    onSelect={(val) => handleSelect(i, val)}
                    hasUpstreamFilter={
                      hasAnyParentFilter ||
                      Object.entries(selections).some(([ki, v]) => Number(ki) < i && v != null)
                    }
                    isParentColumn={isParentCol}
                    parentSelectedValue={
                      isParentCol && parentEntry && parentEntry.selectedValues.length > 0
                        ? parentEntry.selectedValues[0]  // show first selected for badge compat
                        : null
                    }
                  />
                );
              })}
            </section>
          </main>
        </div>
      );
    }

    return <HeroView onFile={handleFile} />;
  };

  return (
    <div className="app">
      <header className="app-topbar" role="banner">
        <div className="app-topbar__brand">
          <div className="app-topbar__brand-icon" aria-hidden="true">⊞</div>
          ExcelScope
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

// ── Sub-views ────────────────────────────────────────────────────────────────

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
