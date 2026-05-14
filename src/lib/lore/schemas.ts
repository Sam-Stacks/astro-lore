// Two schemas, kept in lockstep with src/lib/lore/types.ts:
//   - Zod schemas for runtime validation of model output and route input.
//   - JSON Schema literals passed to OpenAI Structured Outputs (response_format).
//
// OpenAI strict mode requires every field to be `required` and additionalProperties=false.
// Optional fields are represented as nullable (e.g. ["string", "null"]).

import { z } from "zod";

// --- Route input (BirthForm) -----------------------------------------------

export const birthFormSchema = z
  .object({
    name: z.string().min(1).max(80),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "birthDate must be YYYY-MM-DD"),
    birthTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "birthTime must be HH:mm")
      .nullish(),
    birthTimeUnknown: z.boolean(),
    birthPlace: z.string().min(1).max(160),
    outputLanguage: z.string().min(2).max(20),
    latitude: z.number().finite().nullish(),
    longitude: z.number().finite().nullish(),
    birthTimezone: z.string().min(1).max(80).nullish(),
    selectedTransitKey: z.string().min(1).max(240).nullish(),
  })
  .refine(
    (v) => v.birthTimeUnknown || (typeof v.birthTime === "string" && v.birthTime.length > 0),
    { message: "birthTime is required unless birthTimeUnknown is true", path: ["birthTime"] }
  )
  .refine(
    (v) => {
      const hasLat = typeof v.latitude === "number";
      const hasLon = typeof v.longitude === "number";
      return hasLat === hasLon;
    },
    { message: "latitude and longitude must both be set together", path: ["longitude"] }
  );

export type BirthFormPayload = z.infer<typeof birthFormSchema>;

// --- AstroLoreReport (the composite UI report) -----------------------------

export const astrologyBreakdownSchema = z.object({
  transit: z.string().min(1),
  natalActivation: z.string().min(1),
  houseArea: z.string().nullable(),
  aspectMeaning: z.string().min(1),
  theme: z.string().min(1),
  coreQuestion: z.string().min(1),
});

export const discernmentGuideSchema = z.object({
  spiralingIf: z.array(z.string().min(1)).min(4).max(8),
  trustIntuitionIf: z.array(z.string().min(1)).min(4).max(8),
});

export const astroLoreReportSchema = z.object({
  chapterTitle: z.string().min(1),
  oneLineSummary: z.string().min(1),
  astroLore: z.string().min(1),
  currentChapter: z.string().min(1),
  howLongThisLasts: z.string().min(1),
  discernmentGuide: discernmentGuideSchema,
  theMove: z.string().min(1),
  currentSky: z.string().min(1),
  whyThisIsShowingUp: z.string().min(1),
  sourceMaterial: z.string().min(1),
  astrologyBreakdown: astrologyBreakdownSchema,
  tags: z.array(z.string()).min(1).max(8),
  intensity: z.number().int().min(1).max(10),
  precisionNote: z.string().nullable(),
  isFallback: z.boolean(),
});

// JSON Schema literal for OpenAI Structured Outputs (strict mode).
// Every property listed in `required`; nullable handled via `["type","null"]`.
export const astroLoreReportJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    chapterTitle: { type: "string" },
    oneLineSummary: { type: "string" },
    astroLore: { type: "string" },
    currentChapter: { type: "string" },
    howLongThisLasts: { type: "string" },
    discernmentGuide: {
      type: "object",
      additionalProperties: false,
      properties: {
        spiralingIf: {
          type: "array",
          items: { type: "string" },
          minItems: 4,
          maxItems: 8,
        },
        trustIntuitionIf: {
          type: "array",
          items: { type: "string" },
          minItems: 4,
          maxItems: 8,
        },
      },
      required: ["spiralingIf", "trustIntuitionIf"],
    },
    theMove: { type: "string" },
    currentSky: { type: "string" },
    whyThisIsShowingUp: { type: "string" },
    sourceMaterial: { type: "string" },
    astrologyBreakdown: {
      type: "object",
      additionalProperties: false,
      properties: {
        transit: { type: "string" },
        natalActivation: { type: "string" },
        houseArea: { type: ["string", "null"] },
        aspectMeaning: { type: "string" },
        theme: { type: "string" },
        coreQuestion: { type: "string" },
      },
      required: ["transit", "natalActivation", "houseArea", "aspectMeaning", "theme", "coreQuestion"],
    },
    tags: { type: "array", items: { type: "string" } },
    intensity: { type: "integer", minimum: 1, maximum: 10 },
    precisionNote: { type: ["string", "null"] },
    isFallback: { type: "boolean" },
  },
  required: [
    "chapterTitle",
    "oneLineSummary",
    "astroLore",
    "currentChapter",
    "howLongThisLasts",
    "discernmentGuide",
    "theMove",
    "currentSky",
    "whyThisIsShowingUp",
    "sourceMaterial",
    "astrologyBreakdown",
    "tags",
    "intensity",
    "precisionNote",
    "isFallback",
  ],
} as const;

// --- AstroTweet atom (the workbook's native short form) --------------------

export const astroTweetAtomSchema = z.object({
  title: z.string().min(1),
  hook: z.string().min(1),
  behavior: z.string().min(1),
  truth: z.string().min(1),
  tags: z.array(z.string()).min(1).max(6),
  intensity: z.number().int().min(1).max(10),
  is_fallback: z.boolean(),
});

export type AstroTweetAtomParsed = z.infer<typeof astroTweetAtomSchema>;
