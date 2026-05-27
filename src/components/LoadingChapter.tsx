"use client";

import { useEffect, useState } from "react";

const STAGES = [
  "Calculating your chart…",
  "Reading current sky…",
  "Building My Chart…",
  "Checking today’s activations…",
];

export function LoadingChapter() {
  const [idx, setIdx] = useState(0);
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % STAGES.length), 1400);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => setIsSlow(true), 12000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      className="lumen-loading-card w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center shadow-xl shadow-black/20 sm:p-8"
    >
      <div className="mx-auto h-3 w-3 animate-pulse rounded-full bg-[var(--lumen-acid)] shadow-lg shadow-[rgba(217,255,62,0.4)]" />
      <p className="lumen-chrome-text mt-4 text-base font-semibold">Building your chart</p>
      <p className="mt-2 text-sm text-zinc-300">{STAGES[idx]}</p>
      <div className="mt-5 grid grid-cols-4 gap-2" aria-hidden="true">
        {STAGES.map((stage, stageIdx) => (
          <span
            key={stage}
            className={`h-1 rounded-full transition ${
              stageIdx <= idx ? "bg-[var(--lumen-acid)] shadow-[0_0_12px_rgba(217,255,62,0.28)]" : "bg-white/10"
            }`}
          />
        ))}
      </div>
      {isSlow ? (
        <p className="lumen-notice mt-5 rounded-xl border px-3 py-2 text-sm leading-relaxed text-amber-100/90">
          Still working. If the service was asleep, the first request can take longer.
        </p>
      ) : null}
    </div>
  );
}
