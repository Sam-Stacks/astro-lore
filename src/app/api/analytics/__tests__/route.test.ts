import { afterEach, describe, expect, it, vi } from "vitest";

const privateValues =
  /Example Person|2001-04-05|03:14|Exampleville|12\.345|-67\.89|full report text/i;

describe("POST /api/analytics", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs only a sanitized analytics event", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const { POST } = await import("../route");

    const res = await POST(
      new Request("https://astro-lore.test/api/analytics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          event: "report_started",
          payload: {
            provider: "skyfield",
            birthTimeKnown: true,
            outputLanguage: "English",
            name: "Example Person",
            birthDate: "2001-04-05",
            birthTime: "03:14",
            birthPlace: "Exampleville, EX",
            latitude: 12.345,
            longitude: -67.89,
            reportText: "full report text",
          },
          timestamp: "2026-05-25T12:00:00.000Z",
        }),
      })
    );

    expect(res.status).toBe(204);
    expect(info).toHaveBeenCalledTimes(1);
    const [tag, event] = info.mock.calls[0] ?? [];
    expect(tag).toBe("[astro-lore:analytics]");
    expect(event).toEqual({
      event: "report_started",
      payload: {
        provider: "skyfield",
        birthTimeKnown: true,
        outputLanguage: "English",
      },
      timestamp: "2026-05-25T12:00:00.000Z",
    });
    expect(JSON.stringify(event)).not.toMatch(privateValues);
  });

  it("rejects unknown event names", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const { POST } = await import("../route");

    const res = await POST(
      new Request("https://astro-lore.test/api/analytics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event: "birth_data_uploaded", payload: {} }),
      })
    );

    expect(res.status).toBe(400);
    expect(info).not.toHaveBeenCalled();
  });
});
