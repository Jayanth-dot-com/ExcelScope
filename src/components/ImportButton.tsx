/**
 * ImportButton.tsx
 * Accessible file-picker button for .xlsx / .xls files.
 * Triggers a hidden <input type="file"> so we can style it freely.
 */

import React, { useRef, useCallback } from 'react';

interface ImportButtonProps {
  onFile: (file: File) => void;
  disabled?: boolean;
  label?: string;
}

const ImportButton: React.FC<ImportButtonProps> = ({
  onFile,
  disabled = false,
  label = 'Import Excel File',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFile(file);
        // Reset so the same file can be re-imported
        e.target.value = '';
      }
    },
    [onFile]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputRef.current?.click();
      }
    },
    []
  );

  return (
    <>
      {/* Hidden native file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleChange}
        aria-hidden="true"
        tabIndex={-1}
        style={{ display: 'none' }}
      />

      {/* Visible styled button */}
      <button
        className="import-btn"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-label={label}
        aria-busy={disabled}
        type="button"
      >
        <span className="import-btn__icon" aria-hidden="true">
          {/* Upload arrow SVG */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </span>
        <span className="import-btn__text">{label}</span>
      </button>
    </>
  );
};

export default ImportButton;
