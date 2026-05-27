export type AnalyticsEventName =
  | "report_started"
  | "report_succeeded"
  | "report_failed"
  | "share_copied"
  | "card_copied"
  | "card_image_saved"
  | "pin_opened";

type AnalyticsPayload = Record<string, string | boolean | undefined>;

export type AnalyticsEvent = {
  event: AnalyticsEventName;
  payload: AnalyticsPayload;
  timestamp: string;
};

type RawPayload = Record<string, unknown>;

const EVENT_FIELDS = {
  report_started: ["provider", "birthTimeKnown", "outputLanguage"],
  report_succeeded: [
    "provider",
    "isFallback",
    "fallbackReason",
    "contentQualityWarning",
    "durationBucket",
  ],
  report_failed: ["provider", "errorCategory"],
  share_copied: ["method", "success"],
  card_copied: ["cardType", "planet", "success"],
  card_image_saved: ["cardType", "planet", "success"],
  pin_opened: ["pinType"],
} as const satisfies Record<AnalyticsEventName, readonly string[]>;

export function isAnalyticsEventName(value: unknown): value is AnalyticsEventName {
  return typeof value === "string" && value in EVENT_FIELDS;
}

export function buildAnalyticsEvent(
  event: AnalyticsEventName,
  payload: RawPayload = {}
): AnalyticsEvent {
  const safePayload: AnalyticsPayload = {};
  for (const field of EVENT_FIELDS[event]) {
    const value = payload[field];
    if (typeof value === "string" || typeof value === "boolean") {
      safePayload[field] = value;
    }
  }

  return {
    event,
    payload: safePayload,
    timestamp: typeof payload.timestamp === "string" ? payload.timestamp : new Date().toISOString(),
  };
}

export function trackEvent(event: AnalyticsEventName, payload: RawPayload = {}) {
  const safeEvent = buildAnalyticsEvent(event, payload);
  console.info("[astro-lore:analytics]", safeEvent);
  sendAnalyticsEvent(safeEvent);
}

function sendAnalyticsEvent(event: AnalyticsEvent) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify(event);
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    const blob = new Blob([body], { type: "application/json" });
    navigator.sendBeacon("/api/analytics", blob);
    return;
  }
  void fetch("/api/analytics", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}
