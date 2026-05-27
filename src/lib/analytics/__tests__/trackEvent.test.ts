import { describe, expect, it, vi } from "vitest";
import {
  buildAnalyticsEvent,
  trackEvent,
  type AnalyticsEventName,
} from "@/lib/analytics/trackEvent";

const privateValues =
  /Example Person|2001-04-05|03:14|Exampleville|12\.345|-67\.89|Moon in Aries|full report text|OPENAI/i;

function eventText(event: unknown) {
  return JSON.stringify(event);
}

describe("privacy-safe analytics events", () => {
  it("keeps report_started payloads to non-sensitive fields", () => {
    const event = buildAnalyticsEvent("report_started", {
      provider: "skyfield",
      birthTimeKnown: true,
      outputLanguage: "English",
      timestamp: "2026-05-25T12:00:00.000Z",
      name: "Example Person",
      birthDate: "2001-04-05",
      birthTime: "03:14",
      birthPlace: "Exampleville, EX",
      latitude: 12.345,
      longitude: -67.89,
    });

    expect(event).toEqual({
      event: "report_started",
      payload: {
        provider: "skyfield",
        birthTimeKnown: true,
        outputLanguage: "English",
      },
      timestamp: "2026-05-25T12:00:00.000Z",
    });
    expect(eventText(event)).not.toMatch(privateValues);
  });

  it("keeps share_copied payloads away from report text", () => {
    const event = buildAnalyticsEvent("share_copied", {
      method: "clipboard",
      success: true,
      reportText: "full report text",
      chapterTitle: "Moon in Aries",
      selectedTransit: "Neptune conjunct Moon",
    });

    expect(event.payload).toEqual({ method: "clipboard", success: true });
    expect(eventText(event)).not.toMatch(privateValues);
  });

  it("keeps card_copied payloads to card type, planet, and success", () => {
    const event = buildAnalyticsEvent("card_copied", {
      cardType: "natalPlacement",
      planet: "Moon",
      success: true,
      copiedText: "Astro Lore\nMoon in Aries\nFast feelings. Zero patience for weird mixed signals.",
      birthDate: "2001-04-05",
      birthPlace: "Exampleville, EX",
      coordinates: "12.345,-67.89",
      house: "11th house",
    });

    expect(event.payload).toEqual({
      cardType: "natalPlacement",
      planet: "Moon",
      success: true,
    });
    expect(eventText(event)).not.toMatch(privateValues);
    expect(eventText(event)).not.toContain("11th house");
  });

  it("keeps card_image_saved payloads away from image content", () => {
    const event = buildAnalyticsEvent("card_image_saved", {
      cardType: "natalPlacement",
      planet: "Moon",
      success: true,
      svg: "<svg>Moon in Aries 11th house</svg>",
      imageText: "Astro Lore\nMoon in Aries\nFast feelings.",
      birthDate: "2001-04-05",
      birthPlace: "Exampleville, EX",
      coordinates: "12.345,-67.89",
      house: "11th house",
    });

    expect(event.payload).toEqual({
      cardType: "natalPlacement",
      planet: "Moon",
      success: true,
    });
    expect(eventText(event)).not.toMatch(privateValues);
    expect(eventText(event)).not.toContain("11th house");
    expect(eventText(event)).not.toContain("<svg>");
  });

  it("keeps pin_opened payloads to pin type only", () => {
    const event = buildAnalyticsEvent("pin_opened", {
      pinType: "timing",
      pinTitle: "When the private thing got loud",
      pinText: "full report text",
    });

    expect(event.payload).toEqual({ pinType: "timing" });
    expect(eventText(event)).not.toContain("full report text");
  });

  it("keeps report_failed payloads away from birth data and raw errors", () => {
    const event = buildAnalyticsEvent("report_failed", {
      provider: "skyfield",
      errorCategory: "provider_failed",
      errorMessage: "failed for Example Person born 2001-04-05 at 03:14 in Exampleville",
      rawContextJson: { birthPlace: "Exampleville, EX" },
      apiKey: "OPENAI",
    });

    expect(event.payload).toEqual({
      provider: "skyfield",
      errorCategory: "provider_failed",
    });
    expect(eventText(event)).not.toMatch(privateValues);
  });

  it("logs only the sanitized analytics event", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    trackEvent("report_succeeded", {
      provider: "skyfield",
      isFallback: false,
      fallbackReason: "none",
      contentQualityWarning: true,
      durationBucket: "30s-60s",
      name: "Example Person",
      reportText: "full report text",
    });

    expect(info).toHaveBeenCalledTimes(1);
    const [tag, event] = info.mock.calls[0] ?? [];
    expect(tag).toBe("[astro-lore:analytics]");
    expect((event as { event?: AnalyticsEventName }).event).toBe("report_succeeded");
    expect(eventText(event)).not.toMatch(privateValues);

    info.mockRestore();
  });
});
