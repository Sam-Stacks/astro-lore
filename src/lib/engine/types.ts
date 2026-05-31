// Theme-agnostic report contracts for the future reusable Astro Engine.
// These types are not wired into runtime behavior yet. They describe the
// destination shape that Astro Lore and future skins can render.

import type { AspectName } from "@/lib/data/aspectDrama";
import type { PlanetName, RankedTransitTiming, ZodiacSign } from "@/lib/astro/types";

export type EngineSafetyFlags = {
  /** True when the user's birth time was supplied and houses/Rising can be shown. */
  birthTimeKnown: boolean;
  /** True when houses are reliable enough for user-facing output. */
  housesKnown: boolean;
  /** True when Rising is allowed in the rendered output. */
  risingVisible: boolean;
  /** True when house details are allowed in the rendered output. */
  housesVisible: boolean;
  /** True when the output is safe for Copy / Save image surfaces. */
  shareSafe: boolean;
  /** True when the output excludes birth date, birth time, birth place, and coordinates. */
  privateBirthDataExcluded: boolean;
  /** True when the output includes fallback or reduced-confidence interpretation. */
  fallbackUsed: boolean;
};

export type InterpretationMeta = {
  /** Contract version for future adapters and fixture comparisons. */
  contractVersion: "1";
  /** Producing layer, not the visual theme rendering it. */
  producedBy: "astro-engine";
  /** App or style profile applied after chart facts were interpreted. */
  styleProfileId: string;
  /** Optional model/provider label when an LLM contributed to the interpretation. */
  model?: string | null;
  /** Optional stable reference to the chart facts source used by this report. */
  chartFactsId?: string | null;
  /** ISO timestamp for when the report contract was produced, if available. */
  generatedAtISO?: string | null;
  /** Human-safe notes about reduced precision or fallback state. */
  warnings: string[];
};

export type ShareLine = {
  id: string;
  text: string;
  /** Intended surface for this line; presentation decides where to place it. */
  surface: "copy" | "image" | "card" | "social" | "any";
  /** Whether this line may appear in public/shareable surfaces. */
  isPublicSafe: boolean;
  /** Optional source pointer for adapters, such as `sunRead` or `dailyGuide`. */
  source?: string | null;
};

export type TechnicalNote = {
  id: string;
  title: string;
  body: string;
  /** User-safe factual labels that support the interpretation. */
  facts: string[];
  /** Whether this note is suitable for normal user-facing display. */
  userVisible: boolean;
};

export type NatalPlacementRead = {
  id: string;
  placementType:
    | "sun"
    | "moon"
    | "rising"
    | "personal_planet"
    | "outer_planet"
    | "loud_house"
    | "chart_pattern"
    | "chart_tension";
  planet?: PlanetName | null;
  sign?: ZodiacSign | null;
  house?: number | null;
  retrograde?: boolean | null;
  title: string;
  /** Hook-first user-facing line. */
  hook: string;
  /** Longer theme-agnostic interpretation. */
  read: string;
  keywords: string[];
  shareLines: ShareLine[];
  technicalSourceNotes: TechnicalNote[];
  safetyFlags: EngineSafetyFlags;
};

export type TransitInfluenceRead = {
  id: string;
  transitPlanet: PlanetName;
  transitSign: ZodiacSign | null;
  aspect: AspectName;
  natalTarget: PlanetName | "Ascendant";
  natalTargetSign: ZodiacSign | null;
  transitHouse: number | null;
  natalHouse: number | null;
  title: string;
  /** Plain-language transit label, such as "Mars meets your Sun". */
  plainLanguageLabel: string;
  /** User-facing intensity label, such as "loud" or "background hum". */
  intensityLabel: string;
  /** Numeric score may exist for ranking but should not lead the UI. */
  intensityScore?: number | null;
  /** Felt timing label, such as "building now" or "long arc". */
  feltTiming: string;
  timing?: RankedTransitTiming | null;
  read: string;
  do: string[];
  dont: string[];
  watchFor: string[];
  shareLines: ShareLine[];
  technicalSourceNotes: TechnicalNote[];
  safetyFlags: EngineSafetyFlags;
};

export type FullNatalReport = {
  reportType: "natal";
  meta: InterpretationMeta;
  identitySynthesis: string;
  bigThreeSynthesis: string;
  sunRead: NatalPlacementRead | null;
  moonRead: NatalPlacementRead | null;
  risingRead: NatalPlacementRead | null;
  personalPlanetReads: NatalPlacementRead[];
  outerPlanetReads: NatalPlacementRead[];
  loudHouseReads: NatalPlacementRead[];
  chartPatterns: NatalPlacementRead[];
  chartTensions: NatalPlacementRead[];
  shareLines: ShareLine[];
  technicalSourceNotes: TechnicalNote[];
  safetyFlags: EngineSafetyFlags;
};

export type FullTransitReport = {
  reportType: "transit";
  meta: InterpretationMeta;
  dailyGuide: string;
  verbHeadline: string;
  coreQuestion: string | null;
  do: string[];
  dont: string[];
  watchFor: string[];
  feltTiming: string;
  featuredInfluence: TransitInfluenceRead;
  shortTermInfluences: TransitInfluenceRead[];
  longTermInfluences: TransitInfluenceRead[];
  whyThisIsHappening: string;
  astrologyNote: TechnicalNote | null;
  shareLines: ShareLine[];
  technicalSourceNotes: TechnicalNote[];
  safetyFlags: EngineSafetyFlags;
};
