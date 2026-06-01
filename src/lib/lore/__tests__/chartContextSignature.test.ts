import { beforeEach, describe, expect, it } from "vitest";
import { createHmac } from "crypto";
import type { AstrologyContext } from "@/lib/astro/types";
import {
  sanitizeAstrologyContext,
  signChartContext,
  verifyChartSignature,
} from "@/lib/lore/chartContextSignature";

function context(): AstrologyContext {
  return {
    user: { name: "Private Person", birthTimeKnown: true, outputLanguage: "English" },
    natal: {
      sunSign: "Scorpio",
      moonSign: "Aries",
      risingSign: "Gemini",
      housesKnown: true,
      planets: [{ planet: "Sun", sign: "Scorpio", house: 6 }],
    },
    currentSky: {
      dateTimeISO: "2026-05-28T12:00:00.000Z",
      transitingPlanets: [{ planet: "Mars", sign: "Taurus", house: 12 }],
    },
    rankedTransits: [
      {
        transitPlanet: "Mars",
        transitSign: "Taurus",
        transitHouse: 12,
        aspect: "conjunction",
        natalTarget: "Sun",
        natalTargetSign: "Scorpio",
        natalHouse: 6,
        orbDegrees: 1.2,
        applying: true,
        score: 88,
        scoreReasons: ["tight orb"],
      },
    ],
    precision: { birthTimeKnown: true, housesReliable: true, note: null },
  };
}

describe("chart context signatures", () => {
  beforeEach(() => {
    process.env.CHART_CONTEXT_SECRET = "test-chart-secret";
  });

  it("round trips only sanitized chart context", () => {
    const token = signChartContext(context(), 1_000);
    const verified = verifyChartSignature(token, 2_000);

    expect(verified).toEqual(sanitizeAstrologyContext(context()));
    expect(verified?.user.name).toBe("Reader");
  });

  it("includes chartFactsHash in the signed payload without adding raw meta to context", () => {
    const token = signChartContext(context(), 1_000);
    const payload = decodePayload(token);

    expect(payload.chartFactsHash).toEqual(expect.stringMatching(/^[a-f0-9]{64}$/));
    expect(payload.context.meta).toBeUndefined();
  });

  it("rejects a correctly signed payload when chartFactsHash does not match the context", () => {
    const token = signChartContext(context(), 1_000);
    const payload = decodePayload(token);
    const forgedToken = encodeAndSignPayload({
      ...payload,
      chartFactsHash: "0".repeat(64),
    });

    expect(verifyChartSignature(forgedToken, 2_000)).toBeNull();
  });

  it("accepts legacy signed payloads without chartFactsHash during the transition", () => {
    const legacyToken = encodeAndSignPayload({
      version: 1,
      issuedAt: 1_000,
      expiresAt: 1_000 + 15 * 60 * 1000,
      context: sanitizeAstrologyContext(context()),
    });

    expect(verifyChartSignature(legacyToken, 2_000)).toEqual(
      sanitizeAstrologyContext(context())
    );
  });

  it("rejects expired tokens", () => {
    const token = signChartContext(context(), 1_000);

    expect(verifyChartSignature(token, 1_000 + 16 * 60 * 1000)).toBeNull();
  });
});

function decodePayload(token: string) {
  const [encodedPayload] = token.split(".");
  if (!encodedPayload) throw new Error("Missing encoded payload");
  return JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as {
    chartFactsHash?: string;
    context: AstrologyContext;
  };
}

function encodeAndSignPayload(payload: unknown) {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", "test-chart-secret")
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}
