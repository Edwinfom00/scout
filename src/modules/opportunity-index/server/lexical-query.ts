import { foldKey } from "@/modules/opportunity-index/server/normalization/text";

const MAX_TERMS = 20;

const MAX_WORDS_PER_TERM = 5;

function termToTsquery(term: string): string | null {
  const words = foldKey(term)
    .split(" ")
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((word) => word.length > 0)
    .slice(0, MAX_WORDS_PER_TERM);
  if (words.length === 0) return null;
  return words.length === 1 ? `${words[0]}:*` : `(${words.join(" <-> ")})`;
}

export function buildAnyTermQuery(terms: readonly string[]): string | null {
  const parts = [
    ...new Set(
      terms
        .slice(0, MAX_TERMS)
        .map(termToTsquery)
        .filter((part): part is string => part !== null),
    ),
  ];
  return parts.length === 0 ? null : parts.join(" | ");
}

export function buildAllWordsQuery(text: string): string | null {
  const words = foldKey(text)
    .split(" ")
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((word) => word.length > 0)
    .slice(0, MAX_TERMS);
  return words.length === 0
    ? null
    : words.map((word) => `${word}:*`).join(" & ");
}
