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
      className="comet-loading-card lumen-loading-shell w-full max-w-[440px]"
    >
      <div className="comet-starburst lumen-loading-orb" />
      <p className="lumen-kicker">loading</p>
      <p className="lumen-loading-title">Building your chart</p>
      <p className="lumen-loading-stage">{STAGES[idx]}</p>
      <div className="lumen-loading-bars" aria-hidden="true">
        {STAGES.map((stage, stageIdx) => (
          <span
            key={stage}
            className={stageIdx <= idx ? "is-active" : ""}
          />
        ))}
      </div>
      {isSlow ? (
        <p className="lumen-note lumen-note-warn mt-5">
          Still working. If the service was asleep, the first request can take longer.
        </p>
      ) : null}
    </div>
  );
}
