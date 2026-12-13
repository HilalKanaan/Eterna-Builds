"use client";

import { useEffect, useState } from "react";

// The intro splash. Its animation is pure CSS (see #eb-preloader in
// globals.css): it starts at first paint, ends by itself after about 1.1 s and
// never waits for JavaScript. This component only tells the hero when to start
// its entrance, then removes the splash from the page.

const BAR_COUNT = 5;
const REVEAL_AT_MS = 550; // when the bars start to lift (CSS: 0.55s)
const DONE_AT_MS = 1150; // after the last bar has gone (CSS: 1.1s)

const FRONT = "#21504E";
const SIDE = "#163531";

// Traced from the official Eterna Builds logo: three slabs, front and side faces.
const LOGO_PATHS = [
  { d: "M11 89 L260 1 L260 82 L11 145 Z", fill: FRONT },
  { d: "M260 1 L363 97 L363 150 L260 82 Z", fill: SIDE },
  { d: "M11 170 L215 125 L215 198 L11 226 Z", fill: FRONT },
  { d: "M215 125 L363 178 L363 230 L215 198 Z", fill: SIDE },
  { d: "M11 253 L148 242 L148 308 L11 308 Z", fill: FRONT },
  { d: "M148 242 L363 257 L363 308 L148 308 Z", fill: SIDE },
];

type IntroWindow = Window & { __ebPreloaderDone?: boolean; __ebIntroLate?: boolean };

export default function Preloader() {
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const w = window as IntroWindow;
    try {
      sessionStorage.setItem("eb-preloader-seen", "1");
    } catch {
      // Storage can be blocked; the splash then simply plays again next visit.
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const skipped =
      document.documentElement.classList.contains("eb-skip-intro") || reducedMotion;

    // The CSS animation started at first paint, so time everything from there.
    const firstPaint = performance.getEntriesByType("paint")[0]?.startTime ?? 0;
    const elapsed = performance.now() - firstPaint;
    const revealIn = skipped ? 0 : Math.max(0, REVEAL_AT_MS - elapsed);
    const doneIn = skipped ? 0 : Math.max(0, DONE_AT_MS - elapsed);

    // If the page became interactive well after the splash had gone, the hero
    // has already been on screen: replaying its entrance would make it flash.
    w.__ebIntroLate = reducedMotion || (skipped ? elapsed > 400 : elapsed > DONE_AT_MS + 150);

    const reveal = setTimeout(() => {
      w.__ebPreloaderDone = true;
      window.dispatchEvent(new CustomEvent("preloaderComplete"));
    }, revealIn);
    const done = setTimeout(() => setMounted(false), doneIn);

    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div id="eb-preloader" aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <div
          key={i}
          className="eb-pre-bar"
          style={
            {
              "--i": i,
              top: `${i * (100 / BAR_COUNT)}%`,
              height: `${100 / BAR_COUNT + 0.5}%`, // slight overlap prevents gaps
            } as React.CSSProperties
          }
        />
      ))}

      <div className="eb-pre-content absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
        <svg viewBox="0 0 374 310" className="w-24 md:w-32 h-auto" fill="none">
          {LOGO_PATHS.map((p) => (
            <path
              key={p.d}
              d={p.d}
              pathLength={1}
              stroke="#f7f9f9"
              strokeWidth="1.5"
              fill="none"
              style={{ "--fill": p.fill } as React.CSSProperties}
            />
          ))}
        </svg>

        <span className="eb-pre-brand absolute bottom-12 text-light-grey/50 text-xs tracking-[0.4em] uppercase font-heading">
          Eterna Builds
        </span>
      </div>
    </div>
  );
}
