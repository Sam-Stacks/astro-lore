"use client";

import { useEffect, useState } from "react";

const STAGES = [
  "Pulling current sky…",
  "Ranking transits…",
  "Reading the rule pack…",
  "Writing your chapter…",
];

export function LoadingChapter() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % STAGES.length), 1400);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-10 text-center">
      <div className="h-3 w-3 animate-pulse rounded-full bg-fuchsia-500 shadow-lg shadow-fuchsia-500/50" />
      <p className="text-sm text-zinc-300">{STAGES[idx]}</p>
    </div>
  );
}
