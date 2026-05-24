import { bannedPhraseStrings } from "@/lib/data/bannedPhrases";

/**
 * Manual voice rules layered on top of the workbook export.
 * The workbook file is generated, so artifact-specific bans live here.
 */
export const voiceArtifactBannedPhraseStrings: readonly string[] = [
  "this chapter invites you",
  "your emotional truth",
  "deep transformation",
  "healing journey",
  "step into your power",
  "honor your needs",
  "inner child",
  "soul lesson",
  "divine timing",
  "you may be feeling",
  "source code",
  "lore realm",
  "current pull",
  "emotional operating system",
  "hidden mechanic",
  "transformation portal",
  "shadow work",
  "public persona",
  "hidden chaos",
  "shadows of self-doubt",
  "walking a tightrope",
  "the contrast is loud",
  "project confidence",
  "emotional truth",
  "inner chaos",
] as const;

export const allBannedPhraseStrings: readonly string[] = [
  ...bannedPhraseStrings,
  ...voiceArtifactBannedPhraseStrings,
] as const;
