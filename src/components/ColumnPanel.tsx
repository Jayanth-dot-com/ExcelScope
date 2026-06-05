/**
 * ColumnPanel.tsx
 * A single card representing one Excel column.
 * Shows a summary and an expand button that reveals ColumnTabs.
 *
 * NEW: accepts selectedValue + onSelect so clicking a value in the tab
 *      sets it as the active filter for downstream columns.
 *      hasUpstreamFilter: true when any column to the left has a selection
 *      (used to show the "filtered" badge on the header).
 */

import React, { useState, useId } from 'react';
import { ColumnData } from '../types/index.d';
import ColumnTabs from './ColumnTabs';

interface ColumnPanelProps {
  column: ColumnData;
  index: number;
  selectedValue: string | null;
  onSelect: (value: string | null) => void;
  hasUpstreamFilter: boolean;
}

function diversityLabel(col: ColumnData): { label: string; color: string } {
  if (col.totalCells === 0) return { label: 'empty', color: '#94a3b8' };
  const ratio = col.valueCounts.size / col.totalCells;
  if (ratio > 0.9)  return { label: 'high diversity', color: '#8b5cf6' };
  if (ratio > 0.4)  return { label: 'mixed',          color: '#f59e0b' };
  if (ratio > 0.1)  return { label: 'some repeats',   color: '#10b981' };
  return               { label: 'low diversity',  color: '#3b82f6' };
}

const ColumnPanel: React.FC<ColumnPanelProps> = ({
  column,
  index,
  selectedValue,
  onSelect,
  hasUpstreamFilter,
}) => {
  const [expanded, setExpanded] = useState(false);
  const panelId  = useId();
  const tabId    = `tab-${panelId}`;
  const regionId = `region-${panelId}`;
  const { label: divLabel, color: divColor } = diversityLabel(column);

  const toggle = () => setExpanded(prev => !prev);

  const accents = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];
  const accent  = accents[index % accents.length];

  const isFiltered = selectedValue !== null;

  return (
    <article
      className={`col-panel ${expanded ? 'col-panel--expanded' : ''} ${isFiltered ? 'col-panel--selected' : ''}`}
      aria-labelledby={tabId}
      style={{ '--panel-accent': accent } as React.CSSProperties}
    >
      {/* ── Header ──────────────────────────────────────── */}
      <header className="col-panel__header">
        <div className="col-panel__meta">
          <span className="col-panel__index" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="col-panel__title-group">
            <h2 id={tabId} className="col-panel__title" title={column.name}>
              {column.name}
            </h2>
            <div className="col-panel__chips">
              <span
                className="col-panel__chip"
                style={{ color: divColor, borderColor: `${divColor}40`, background: `${divColor}12` }}
              >
                {divLabel}
              </span>
              {/* "filtered" badge when upstream selection narrows this column */}
              {hasUpstreamFilter && (
                <span className="col-panel__chip col-panel__chip--filtered" aria-label="Filtered by upstream selection">
                  filtered
                </span>
              )}
              {/* "active filter" badge when this column itself has a selection */}
              {isFiltered && (
                <button
                  className="col-panel__chip col-panel__chip--active"
                  onClick={() => onSelect(null)}
                  aria-label={`Clear filter: ${column.name} = ${selectedValue}`}
                  title="Click to clear this filter"
                  type="button"
                >
                  {selectedValue} ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stat row */}
        <dl className="col-panel__stats">
          <div className="col-panel__stat">
            <dt>Unique</dt>
            <dd>{column.valueCounts.size}</dd>
          </div>
          <div className="col-panel__stat">
            <dt>Cells</dt>
            <dd>{column.totalCells}</dd>
          </div>
        </dl>

        {/* Expand button */}
        <button
          className="col-panel__toggle"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={regionId}
          aria-label={`${expanded ? 'Collapse' : 'Expand'} ${column.name} column details`}
          type="button"
        >
          <svg
            className="col-panel__toggle-icon"
            width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
          <span className="col-panel__toggle-label">
            {expanded ? 'Collapse' : 'View values'}
          </span>
        </button>
      </header>

      {/* ── Expandable region ───────────────────────────── */}
      <div
        id={regionId}
        role="region"
        aria-labelledby={tabId}
        className="col-panel__body"
        hidden={!expanded}
      >
        {expanded && (
          <ColumnTabs
            column={column}
            onClose={() => setExpanded(false)}
            selectedValue={selectedValue}
            onSelect={onSelect}
          />
        )}
      </div>
    </article>
  );
};

export default ColumnPanel;
