'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronUp, Globe, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LANGUAGES } from '@/data/languages';
import { motionTokens } from '@/lib/motion-tokens';

interface LanguagePickerProps {
  selectedLanguage: number;
  onSelect: (index: number) => void;
  showMorphHighlight?: boolean;
}

export default function LanguagePicker({
  selectedLanguage,
  onSelect,
  showMorphHighlight = false,
}: LanguagePickerProps) {
  const reduced = useReducedMotion();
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
      <AnimatePresence>
        {open && (
          <motion.div
            className="lang-popover"
            role="dialog"
            aria-label="Choose a language"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            transition={
              reduced
                ? { duration: motionTokens.duration.instant }
                : motionTokens.spring.smooth
            }
          >
            <div className="lang-search-wrap">
              <Search
                className="lang-search-icon"
                size={14}
                aria-hidden="true"
              />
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
                  <X size={12} aria-hidden="true" />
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
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        className={`nav-pill-btn lang-trigger ${
          selectedLanguage >= 0 || open ? 'is-selected' : ''
        }`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        {(showMorphHighlight || open || selectedLanguage >= 0) && (
          <motion.span
            className="nav-pill-bg"
            layoutId="nav-pill"
            transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
            aria-hidden="true"
          />
        )}
        <span className="nav-pill-label lang-trigger-inner">
          <Globe size={13} aria-hidden="true" />
          <span className="lang-trigger-text">{currentLabel}</span>
          <ChevronUp
            size={13}
            className={`lang-trigger-chevron ${open ? 'is-open' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>
    </div>
  );
}
