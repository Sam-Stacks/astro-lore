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
      className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center shadow-xl shadow-black/20 sm:p-8"
    >
      <div className="mx-auto h-3 w-3 animate-pulse rounded-full bg-fuchsia-500 shadow-lg shadow-fuchsia-500/50" />
      <p className="mt-4 text-base font-semibold text-zinc-100">Building your chart</p>
      <p className="mt-2 text-sm text-zinc-300">{STAGES[idx]}</p>
      <div className="mt-5 grid grid-cols-4 gap-2" aria-hidden="true">
        {STAGES.map((stage, stageIdx) => (
          <span
            key={stage}
            className={`h-1 rounded-full transition ${
              stageIdx <= idx ? "bg-fuchsia-300/80" : "bg-zinc-800"
            }`}
          />
        ))}
      </div>
      {isSlow ? (
        <p className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm leading-relaxed text-amber-100/85">
          Still working. If the service was asleep, the first request can take longer.
        </p>
      ) : null}
    </div>
  );
}
