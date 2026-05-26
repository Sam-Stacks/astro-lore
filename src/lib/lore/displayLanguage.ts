export function cleanStoryLanguage(text: string): string {
  return text
    .replace(/today[’']s active chapter/gi, "today's active energy")
    .replace(/current chapter/gi, "active transit")
    .replace(/chapter arc/gi, "timing window")
    .replace(/read a different chapter/gi, "open another activation")
    .replace(/open file/gi, "read more")
    .replace(/private file|live file/gi, "today")
    .replace(/\bstorylines\b/gi, (m) => matchCase(m, "patterns"))
    .replace(/\bstoryline\b/gi, (m) => matchCase(m, "pattern"))
    .replace(/\bstories\b/gi, (m) => matchCase(m, "patterns"))
    .replace(/\bstory\b/gi, (m) => matchCase(m, "pattern"))
    .replace(/\bchapters\b/gi, (m) => matchCase(m, "activations"))
    .replace(/\bchapter\b/gi, (m) => matchCase(m, "activation"))
    .replace(/\bpages\b/gi, (m) => matchCase(m, "reads"))
    .replace(/\bpage\b/gi, (m) => matchCase(m, "read"))
    .replace(/\bfiles\b/gi, (m) => matchCase(m, "cards"))
    .replace(/\bfile\b/gi, (m) => matchCase(m, "card"))
    .replace(/\bproof\b/gi, (m) => matchCase(m, "note"))
    .replace(/\breceipts\b/gi, (m) => matchCase(m, "notes"))
    .replace(/\breceipt\b/gi, (m) => matchCase(m, "note"))
    .replace(/\bevidence\b/gi, (m) => matchCase(m, "signal"))
    .replace(/\bjourney\b/gi, (m) => matchCase(m, "path"))
    .replace(/\breports\b/gi, (m) => matchCase(m, "reads"))
    .replace(/\breport\b/gi, (m) => matchCase(m, "read"));
}

function matchCase(match: string, replacement: string) {
  if (match === match.toUpperCase()) return replacement.toUpperCase();
  if (match[0] === match[0]?.toUpperCase()) {
    return `${replacement[0]?.toUpperCase() ?? ""}${replacement.slice(1)}`;
  }
  return replacement;
}
