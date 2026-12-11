export function foldTerm(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .trim();
}

export function cleanTerm(value: string) {
  return value.replace(/\s+/gu, " ").trim();
}

export function containsPhrase(foldedText: string, phrase: string) {
  const folded = foldTerm(phrase);
  return folded !== "" && ` ${foldedText} `.includes(` ${folded} `);
}

export function uniqueTerms(values: readonly string[]) {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const value of values) {
    const key = foldTerm(value);
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    unique.push(value);
  }
  return unique;
}
