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
] as const;

export const softStylePhraseStrings: readonly string[] = [
  "journey",
  "energy",
  "alignment",
] as const;

const softStylePhraseSet = new Set<string>(softStylePhraseStrings);

export const hardBannedPhraseStrings: readonly string[] = [
  ...bannedPhraseStrings.filter((phrase) => !softStylePhraseSet.has(phrase)),
  ...voiceArtifactBannedPhraseStrings,
] as const;

export const allDiscouragedPhraseStrings: readonly string[] = [
  ...hardBannedPhraseStrings,
  ...softStylePhraseStrings,
] as const;
