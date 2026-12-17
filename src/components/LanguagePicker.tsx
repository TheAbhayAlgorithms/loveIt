'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGES } from '@/data/languages';

interface LanguagePickerProps {
  selectedLanguage: number;
  onSelect: (index: number) => void;
}

export default function LanguagePicker({
  selectedLanguage,
  onSelect,
}: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return LANGUAGES.map((entry, index) => ({ entry, index }));
    }
    return LANGUAGES.map((entry, index) => ({ entry, index })).filter(
      ({ entry: [lang, phrase] }) =>
        lang.toLowerCase().includes(q) || phrase.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleChoose = (index: number) => {
    onSelect(index);
    setOpen(false);
    setQuery('');
  };

  const currentLabel =
    selectedLanguage >= 0 ? LANGUAGES[selectedLanguage][0] : 'All languages';

  return (
    <div ref={rootRef} className="lang-picker">
      {open && (
        <div
          className="lang-popover"
          role="dialog"
          aria-label="Choose a language"
        >
          <div className="lang-search-wrap">
            <svg
              className="lang-search-icon"
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="7"
                cy="7"
                r="5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M11 11L14.5 14.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <input
              ref={searchInputRef}
              type="text"
              className="lang-search-input"
              placeholder={`Search ${LANGUAGES.length} languages…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search languages"
            />
            {query && (
              <button
                type="button"
                className="lang-search-clear"
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="lang-list" role="listbox" aria-label="Languages">
            {!query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={selectedLanguage === -1}
                className={`lang-option lang-option-all ${
                  selectedLanguage === -1 ? 'is-selected' : ''
                }`}
                onClick={() => handleChoose(-1)}
              >
                <span className="lang-option-name">All languages</span>
                <span className="lang-option-phrase">
                  {LANGUAGES.length} languages
                </span>
              </button>
            )}

            {filtered.length === 0 ? (
              <div className="lang-empty">No matching languages found</div>
            ) : (
              filtered.map(({ entry: [lang, phrase], index }) => (
                <button
                  key={`${lang}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selectedLanguage === index}
                  className={`lang-option ${
                    selectedLanguage === index ? 'is-selected' : ''
                  }`}
                  onClick={() => handleChoose(index)}
                >
                  <span className="lang-option-name">{lang}</span>
                  <span className="lang-option-phrase">{phrase}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <div className="lang-trigger-group">
        <button
          type="button"
          className={`control-btn lang-trigger ${
            selectedLanguage >= 0 ? 'is-active' : ''
          }`}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="8"
              cy="8"
              r="6.25"
              stroke="currentColor"
              strokeWidth="1.35"
            />
            <ellipse
              cx="8"
              cy="8"
              rx="2.8"
              ry="6.25"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <path
              d="M2 8H14"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </svg>
          <span className="lang-trigger-text">{currentLabel}</span>
          <svg
            className={`lang-trigger-chevron ${open ? 'is-open' : ''}`}
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 7.5L6 4.5L9 7.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {selectedLanguage >= 0 && (
          <button
            type="button"
            className="control-btn lang-reset-btn"
            onClick={() => handleChoose(-1)}
            aria-label="Show all languages"
            title="Show all languages"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
