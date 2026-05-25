import type { ReactNode } from "react";
import type { LorePin } from "@/lib/lore/deriveLorePins";
import { trackEvent } from "@/lib/analytics/trackEvent";

export type LorePinCardProps = {
  pin: LorePin;
  children?: ReactNode;
  defaultOpen?: boolean;
};

export function LorePinCard({ pin, children, defaultOpen = false }: LorePinCardProps) {
  const style = pinStyle(pin);
  const marker = markerStyle(pin);
  const layout = pinLayout(pin);

  if (!children) {
    return (
      <section className={`${layout} ${style.shell}`}>
        <DeckTexture pin={pin} />
        <CardOrnaments />
        <PinMarker className={marker} />
        <div className="relative z-10">
          <PinHeader pin={pin} />
        </div>
      </section>
    );
  }

  if (pin.importance === "hero") {
    return (
      <section className={`${layout} ${style.shell}`}>
        <DeckTexture pin={pin} />
        <CardOrnaments />
        <PinMarker className={marker} />
        <div className="relative z-10">
          <PinHeader pin={pin} />
        </div>
        <div className="relative z-10 mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-zinc-200">
          {children}
        </div>
      </section>
    );
  }

  return (
    <details
      className={`${layout} ${style.shell} group`}
      open={defaultOpen}
      onToggle={(event) => {
        if (event.currentTarget.open) {
          trackEvent("pin_opened", { pinType: pin.type });
        }
      }}
    >
      <DeckTexture pin={pin} />
      <CardOrnaments />
      <PinMarker className={marker} />
      <summary className="relative z-10 list-none cursor-pointer [&::-webkit-details-marker]:hidden">
        <PinHeader pin={pin} />
        <span className="mt-3 inline-flex min-h-7 items-center rounded-full border border-white/10 bg-white/[0.045] px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 shadow-inner shadow-white/5 transition group-open:border-fuchsia-300/35 group-open:text-fuchsia-100">
          <span className="group-open:hidden">Open file</span>
          <span className="hidden group-open:inline">Close file</span>
        </span>
      </summary>
      <div className="relative z-10 mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-zinc-200">
        {children}
      </div>
    </details>
  );
}

function PinHeader({ pin }: { pin: LorePin }) {
  const meta = pinMeta(pin);
  const visibleTags = pin.importance === "hero" ? pin.tags : pin.tags?.slice(0, 2);
  return (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-[11px] font-semibold lowercase tracking-[0.02em] text-fuchsia-100/85">
            {pin.title}
          </p>
          {pin.locked ? (
            <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-200">
              public-safe
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="grid h-7 min-w-7 place-items-center rounded-full border border-white/15 bg-white/[0.055] px-2 font-mono text-[10px] font-semibold text-zinc-300 shadow-inner shadow-white/10">
            {meta.index}
          </span>
          <span className="hidden rounded-full border border-fuchsia-300/15 bg-fuchsia-300/10 px-2 py-1 text-[10px] font-semibold lowercase tracking-wide text-fuchsia-100/70 sm:inline">
            {meta.label}
          </span>
        </div>
      </div>
      <p
        className={
          pin.importance === "hero"
            ? "mt-3 text-2xl font-semibold leading-tight tracking-tight text-zinc-50 sm:text-3xl"
            : `mt-2 overflow-hidden font-medium leading-snug text-zinc-50 transition [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] group-open:hidden ${pin.importance === "small" ? "text-[0.82rem]" : "text-[0.92rem]"}`
        }
      >
        {pin.shortText}
      </p>
      {pin.detailText && pin.importance === "hero" ? (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-300 sm:text-base">
          {pin.detailText}
        </p>
      ) : null}
      {visibleTags && visibleTags.length > 0 ? (
        <div className={pin.importance === "hero" ? "mt-3 flex flex-wrap gap-2" : "mt-3 flex flex-wrap gap-1.5"}>
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className={
                pin.importance === "hero"
                  ? "rounded-full border border-white/10 bg-white/[0.055] px-3 py-1 text-xs text-zinc-300 shadow-inner shadow-white/5"
                  : "rounded-full border border-white/10 bg-white/[0.045] px-2 py-0.5 text-[10px] leading-snug text-zinc-300 shadow-inner shadow-white/5"
              }
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      <PinMotifs pin={pin} />
    </div>
  );
}

function PinMarker({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute right-4 top-4 z-20 h-2.5 w-2.5 rounded-full border shadow-[0_0_18px_currentColor] ${className}`}
    />
  );
}

function pinStyle(pin: LorePin) {
  if (pin.type === "share") {
    return {
      shell:
        "relative isolate overflow-hidden rounded-[1.35rem] border border-emerald-300/20 bg-[radial-gradient(circle_at_50%_10%,rgba(52,211,153,0.14),transparent_36%),radial-gradient(circle_at_10%_90%,rgba(168,85,247,0.12),transparent_34%),linear-gradient(145deg,rgba(10,13,18,0.96),rgba(24,20,34,0.86))] p-3 shadow-xl shadow-emerald-950/15 sm:p-4",
    };
  }
  if (pin.importance === "hero") {
    return {
      shell:
        "relative isolate overflow-hidden rounded-[1.6rem] border border-fuchsia-200/25 bg-[radial-gradient(circle_at_22%_0%,rgba(216,180,254,0.22),transparent_36%),radial-gradient(circle_at_85%_16%,rgba(34,211,238,0.10),transparent_32%),linear-gradient(135deg,rgba(42,24,64,0.94),rgba(12,11,20,0.96))] p-4 shadow-2xl shadow-fuchsia-950/20 sm:p-5",
    };
  }
  if (pin.importance === "large") {
    return {
      shell:
        "relative isolate overflow-hidden rounded-[1.35rem] border border-white/10 bg-[radial-gradient(circle_at_18%_10%,rgba(217,70,239,0.13),transparent_36%),linear-gradient(145deg,rgba(37,27,48,0.82),rgba(16,15,24,0.82))] p-3 shadow-xl shadow-black/20 sm:p-4",
    };
  }
  if (pin.importance === "small") {
    return {
      shell:
        "relative isolate overflow-hidden rounded-[1.25rem] border border-white/10 bg-[radial-gradient(circle_at_85%_5%,rgba(244,114,182,0.08),transparent_34%),rgba(14,13,22,0.78)] p-3 shadow-lg shadow-black/10",
    };
  }
  return {
    shell:
      "relative isolate overflow-hidden rounded-[1.35rem] border border-white/10 bg-[radial-gradient(circle_at_78%_12%,rgba(34,211,238,0.09),transparent_34%),linear-gradient(150deg,rgba(24,23,36,0.82),rgba(11,11,18,0.76))] p-3 shadow-lg shadow-black/10 sm:p-4",
  };
}

function pinLayout(pin: LorePin) {
  if (pin.importance === "hero") return "col-span-2 min-h-[13rem]";
  if (pin.type === "spiral") return "col-span-2 min-h-[10rem] open:col-span-2";
  if (pin.type === "astrologyReceipt" || pin.type === "natalSource" || pin.type === "share") {
    return "col-span-1 min-h-[9.5rem] open:col-span-2";
  }
  if (pin.importance === "large") return "col-span-1 min-h-[11rem] open:col-span-2";
  if (pin.importance === "small") return "col-span-1 min-h-[8rem] open:col-span-2";
  return "col-span-1 min-h-[9rem] open:col-span-2";
}

function markerStyle(pin: LorePin) {
  if (pin.importance === "hero") {
    return "border-fuchsia-200 bg-fuchsia-300 text-fuchsia-300";
  }
  if (pin.type === "move" || pin.type === "share") {
    return "border-emerald-200 bg-emerald-300 text-emerald-300";
  }
  if (pin.type === "timing") {
    return "border-cyan-200 bg-cyan-300 text-cyan-300";
  }
  return "border-zinc-200 bg-zinc-300 text-zinc-300";
}

function DeckTexture({ pin }: { pin: LorePin }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[0.28rem] rounded-[1rem] border border-white/[0.07]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.035] [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.72)_1px,transparent_0)] [background-size:18px_18px]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
      <span
        aria-hidden="true"
        className={
          pin.type === "share"
            ? "pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 font-serif text-7xl font-black tracking-[-0.14em] text-white/[0.035] sm:text-8xl"
            : "hidden"
        }
      >
        LORE
      </span>
    </>
  );
}

function CardOrnaments() {
  return (
    <>
      <Corner className="left-3 top-3 rotate-0" />
      <Corner className="right-3 top-3 rotate-90" />
      <Corner className="bottom-3 right-3 rotate-180" />
      <Corner className="bottom-3 left-3 -rotate-90" />
    </>
  );
}

function Corner({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute h-6 w-6 opacity-25 ${className}`}
    >
      <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-xl border-l border-t border-white/25" />
      <span className="absolute left-1 top-1 h-3 w-3 rounded-tl-lg border-l border-t border-fuchsia-200/20" />
    </span>
  );
}

function PinMotifs({ pin }: { pin: LorePin }) {
  const motifs = motifLabels(pin);
  if (motifs.length === 0) return null;
  return (
    <div className="pointer-events-none mt-2 flex flex-wrap gap-1.5">
      {motifs.map((motif, index) => (
        <span
          key={`${motif}-${index}`}
          className={
            index === 0
              ? "rounded-full border border-pink-300/20 bg-pink-300/10 px-2 py-0.5 text-[9px] font-semibold lowercase tracking-wide text-pink-100/75"
              : "rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2 py-0.5 text-[9px] font-semibold lowercase tracking-wide text-cyan-100/70"
          }
        >
          {motif}
        </span>
      ))}
    </div>
  );
}

function pinMeta(pin: LorePin) {
  const indexById: Record<string, string> = {
    chapter: "01",
    scene: "02",
    pattern: "03",
    "spiral-signal": "04",
    timing: "05",
    move: "06",
    "astrology-receipt": "07",
    "natal-source": "08",
    "read-next": "09",
    share: "al",
  };
  return {
    index: indexById[pin.id] ?? "X",
    label: pin.type === "share" ? "card back" : pin.type.replace(/[A-Z]/g, " $&").toLowerCase(),
  };
}

function motifLabels(pin: LorePin): string[] {
  if (pin.type === "chapter") return ["private file", "today"];
  if (pin.type === "scene") return ["irl clue", "watch"];
  if (pin.type === "spiral") return ["proof check", "overread"];
  if (pin.type === "timing") return ["timeline"];
  if (pin.type === "move") return ["next move"];
  if (pin.type === "astrologyReceipt") return ["receipt", "sky proof"];
  if (pin.type === "natalSource") return ["source"];
  if (pin.type === "readNext") return ["queue"];
  if (pin.type === "share") return ["public-safe", "copy"];
  return ["pattern"];
}
