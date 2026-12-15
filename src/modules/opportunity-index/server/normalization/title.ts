import {
  collapseWhitespace,
  foldKey,
  tokenize,
} from "@/modules/opportunity-index/server/normalization/text";

const TRAILING_NOISE = [
  /\s*[-–—|/(]\s*(m\/f\/d(\/x)?|h\/f|f\/h|w\/m\/d|f\/m\/d|m\/w\/d|all genders?)\s*\)?\s*$/i,
  /\s*\((?:remote|hybrid|on-?site|full[- ]?time|part[- ]?time|contract|internship)\)\s*$/i,
  /\s*[-–—|]\s*(?:job\s*)?(?:id|ref|reference|req)[:#\s-]*\w+\s*$/i,
  /\s*[#(]\s*\d{3,}\s*\)?\s*$/,
];

const SYNONYMS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bsr\b/g, "senior"],
  [/\bsnr\b/g, "senior"],
  [/\bjr\b/g, "junior"],
  [/\bdev\b/g, "developer"],
  [/\bswe\b/g, "software engineer"],
  [/\bsde\b/g, "software engineer"],
  [/\bfront end\b/g, "frontend"],
  [/\bback end\b/g, "backend"],
  [/\bfull stack\b/g, "fullstack"],
  [/\bml\b/g, "machine learning"],
  [/\bqa\b/g, "quality assurance"],
  [/\bsre\b/g, "site reliability engineer"],
  [/\bux ui\b/g, "ui ux"],
  [/\bdeveloppeur\b/g, "developer"],
  [/\bdeveloppeuse\b/g, "developer"],
  [/\bingenieur\b/g, "engineer"],
  [/\bingenieure\b/g, "engineer"],
];

const LEVEL_TOKENS = new Set([
  "senior",
  "junior",
  "lead",
  "staff",
  "principal",
  "intern",
  "internship",
  "entry",
  "graduate",
  "mid",
  "level",
  "i",
  "ii",
  "iii",
  "iv",
]);

export function cleanTitle(rawTitle: string): string {
  let title = collapseWhitespace(rawTitle);
  for (const pattern of TRAILING_NOISE) {
    let previous: string;
    do {
      previous = title;
      title = title.replace(pattern, "").trimEnd();
    } while (title !== previous);
  }
  return title || collapseWhitespace(rawTitle);
}

export function normalizeTitle(rawTitle: string): string {
  let key = foldKey(cleanTitle(rawTitle));
  for (const [pattern, replacement] of SYNONYMS)
    key = key.replace(pattern, replacement);
  return collapseWhitespace(key);
}

export function titleCoreTokens(rawTitle: string): string[] {
  return tokenize(normalizeTitle(rawTitle)).filter(
    (token) => !LEVEL_TOKENS.has(token),
  );
}

export function titleKey(rawTitle: string): string {
  return [...new Set(titleCoreTokens(rawTitle))].sort().join(" ");
}

const GENERIC_TOKENS = new Set([
  "engineer",
  "developer",
  "manager",
  "designer",
  "analyst",
  "specialist",
  "consultant",
  "architect",
  "scientist",
  "administrator",
  "coordinator",
  "associate",
  "officer",
  "technician",
  "software",
  "technical",
  "of",
  "and",
  "the",
  "for",
]);

function weight(token: string) {
  return GENERIC_TOKENS.has(token) ? 0.25 : 1;
}

export function titleSimilarity(left: string, right: string): number {
  const a = new Set(titleCoreTokens(left));
  const b = new Set(titleCoreTokens(right));
  if (a.size === 0 || b.size === 0) return 0;
  let matched = 0;
  for (const token of a) if (b.has(token)) matched += weight(token);
  if (matched === 0) return 0;
  const total = (tokens: Set<string>) =>
    [...tokens].reduce((sum, token) => sum + weight(token), 0);
  const containment = matched / Math.min(total(a), total(b));
  const coverage = matched / Math.max(total(a), total(b));
  return Math.round((containment * 0.6 + coverage * 0.4) * 10_000) / 10_000;
}
