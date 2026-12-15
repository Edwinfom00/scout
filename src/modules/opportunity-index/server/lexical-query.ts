import { foldKey } from "@/modules/opportunity-index/server/normalization/text";
import { titleCoreTokens } from "@/modules/opportunity-index/server/normalization/title";

const MAX_TERMS = 40;

const MAX_QUERY_PARTS = 80;

const MAX_ALL_WORDS = 20;

const MAX_WORDS_PER_TERM = 5;

const MIN_TITLE_TOKEN_LENGTH = 3;

const TITLE_STOP_WORDS = new Set(["and", "the", "for", "with", "des", "les", "pour", "avec", "aux", "une"]);

const COMPOUND_SPELLINGS: Readonly<Record<string, string>> = {
  frontend: "(front:A <-> end:A)",
  backend: "(back:A <-> end:A)",
  fullstack: "(full:A <-> stack:A)",
};

function queryWords(text: string): string[] {
  return foldKey(text)
    .split(" ")
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((word) => word.length > 0);
}

function termToTsquery(term: string): string | null {
  const words = queryWords(term).slice(0, MAX_WORDS_PER_TERM);
  if (words.length === 0) return null;
  return words.length === 1 ? `${words[0]}:*` : `(${words.join(" <-> ")})`;
}

function titleTokenQueries(term: string): string[] {
  return titleCoreTokens(term)
    .flatMap(queryWords)
    .filter((token) => token.length >= MIN_TITLE_TOKEN_LENGTH && !TITLE_STOP_WORDS.has(token))
    .flatMap((token) => [`${token}:*A`, ...(COMPOUND_SPELLINGS[token] ? [COMPOUND_SPELLINGS[token]] : [])]);
}

export function buildAnyTermQuery(terms: readonly string[]): string | null {
  const bounded = terms.slice(0, MAX_TERMS);
  const parts = [
    ...new Set([
      ...bounded.map(termToTsquery).filter((part): part is string => part !== null),
      ...bounded.flatMap(titleTokenQueries),
    ]),
  ].slice(0, MAX_QUERY_PARTS);
  return parts.length === 0 ? null : parts.join(" | ");
}

export function buildAllWordsQuery(text: string): string | null {
  const words = queryWords(text).slice(0, MAX_ALL_WORDS);
  return words.length === 0
    ? null
    : words.map((word) => `${word}:*`).join(" & ");
}
