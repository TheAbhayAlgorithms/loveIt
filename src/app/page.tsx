'use client';

import { useCallback, useRef, useState } from 'react';
import RoseCanvas from '@/components/RoseCanvas';
import { Tabs, TabsList, TabsTrigger } from '@/components/tabs';
import { LANGUAGES } from '@/data/languages';

export default function HomePage() {
  const [bloom, setBloom] = useState(0);
  const [isManualBloom, setIsManualBloom] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState(-1);
  const [tappedLanguage, setTappedLanguage] = useState<number | null>(null);
  const [replayTrigger, setReplayTrigger] = useState(0);

  const countRef = useRef<HTMLDivElement>(null);
  const bloomInputRef = useRef<HTMLInputElement>(null);

  const handleProgress = useCallback((countVal: number, bloomVal: number) => {
    if (countRef.current) {
      countRef.current.textContent = countVal.toLocaleString('en-US');
    }
    if (bloomInputRef.current) {
      bloomInputRef.current.value = String(bloomVal);
    }
  }, []);

  const handleTapLanguage = useCallback((index: number) => {
    setTappedLanguage(index);
  }, []);

  const handleBloomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setIsManualBloom(true);
    setBloom(val);
  };

  const handleTabsChange = useCallback((val: string) => {
    const idx = val === 'all' ? -1 : Number(val);
    setSelectedLanguage(idx);
    setTappedLanguage(idx >= 0 ? idx : null);
  }, []);

  const handleReplay = () => {
    setIsManualBloom(false);
    setBloom(0);
    setSelectedLanguage(-1);
    setTappedLanguage(null);
    setReplayTrigger((n) => n + 1);
  };

  const activePhraseIndex =
    tappedLanguage !== null
      ? tappedLanguage
      : selectedLanguage >= 0
        ? selectedLanguage
        : null;

  return (
    <main className="rose-experience">
      <RoseCanvas
        bloom={bloom}
        isManualBloom={isManualBloom}
        autoRotate={autoRotate}
        selectedLanguage={selectedLanguage}
        replayTrigger={replayTrigger}
        onTapLanguage={handleTapLanguage}
        onProgress={handleProgress}
      />

      <header className="hud-header" aria-label="Rose statistics">
        <div ref={countRef} className="hud-count">
          0
        </div>
        <div className="hud-sub">
          times &ldquo;I love you&rdquo;
          <br />
          {LANGUAGES.length} languages
        </div>
      </header>

      <div className="hud-bottom">
        <div className="phrase-readout" aria-live="polite">
          {activePhraseIndex !== null ? (
            <>
              <small className="phrase-label">
                {LANGUAGES[activePhraseIndex][0]}
              </small>
              <span className="phrase-text">
                {LANGUAGES[activePhraseIndex][1]}
              </span>
            </>
          ) : (
            <>
              <small className="phrase-label">
                drag to rotate · pinch or scroll to zoom
              </small>
              <span className="phrase-text">tap any line to read it</span>
            </>
          )}
        </div>

        <div className="tabs-nav-wrap">
          <Tabs
            value={selectedLanguage >= 0 ? String(selectedLanguage) : 'all'}
            onValueChange={handleTabsChange}
          >
            <TabsList aria-label="Choose a language">
              <TabsTrigger value="all">All</TabsTrigger>
              {LANGUAGES.map(([lang], idx) => (
                <TabsTrigger key={`${lang}-${idx}`} value={String(idx)}>
                  {lang}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <nav className="control-bar" aria-label="Rose controls">
          <button
            type="button"
            className="control-btn"
            onClick={handleReplay}
          >
            Replay
          </button>

          <button
            type="button"
            className={`control-btn ${!autoRotate ? 'is-active' : ''}`}
            onClick={() => setAutoRotate((r) => !r)}
          >
            {autoRotate ? 'Pause spin' : 'Spin'}
          </button>

          <label className="control-slider">
            <span>Bloom</span>
            <input
              ref={bloomInputRef}
              type="range"
              min={0}
              max={1}
              step={0.01}
              defaultValue={0}
              onChange={handleBloomChange}
              aria-label="Bloom amount"
            />
          </label>
        </nav>
      </div>
    </main>
  );
}
