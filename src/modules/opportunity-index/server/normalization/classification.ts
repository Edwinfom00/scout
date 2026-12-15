import type {
  OpportunityEmploymentType,
  OpportunitySeniority,
  OpportunitySponsorship,
  OpportunityWorkplaceMode,
} from "@/modules/opportunity-index/@types";
import { foldKey } from "@/modules/opportunity-index/server/normalization/text";

const EMPLOYMENT_PATTERNS: ReadonlyArray<
  readonly [OpportunityEmploymentType, RegExp]
> = [
  ["apprenticeship", /\b(apprentice|apprenticeship|alternance|ausbildung)\b/],
  ["internship", /\b(intern|internship|stage|stagiaire|praktikum)\b/],
  ["temporary", /\b(temporary|temp|seasonal|fixed term|cdd|befristet)\b/],
  [
    "freelance",
    /\b(freelance|freelancer|independent contractor|self employed)\b/,
  ],
  ["contract", /\b(contract|contractor|b2b)\b/],
  ["part_time", /\b(part time|parttime|temps partiel|teilzeit)\b/],
  ["full_time", /\b(full time|fulltime|permanent|temps plein|vollzeit|cdi)\b/],
];

export function classifyEmploymentType(
  value: string | null | undefined,
): OpportunityEmploymentType | null {
  if (!value) return null;
  const key = foldKey(value);
  for (const [type, pattern] of EMPLOYMENT_PATTERNS)
    if (pattern.test(key)) return type;
  return null;
}

const SENIORITY_PATTERNS: ReadonlyArray<
  readonly [OpportunitySeniority, RegExp]
> = [
  [
    "executive",
    /\b(chief|cto|ceo|coo|cfo|cpo|ciso|vice president|vp|svp|evp)\b/,
  ],
  ["director", /\b(director|directeur|directrice|head of)\b/],
  ["principal", /\b(principal|distinguished|fellow)\b/],
  ["manager", /\b(manager|engineering manager|responsable)\b/],
  ["lead", /\b(lead|staff|tech lead|team lead)\b/],
  ["senior", /\b(senior|sr|snr|confirme|confirmee)\b/],
  ["junior", /\b(junior|jr|graduate|debutant|debutante)\b/],
  ["entry", /\b(entry level|entry|trainee|working student|werkstudent)\b/],
  ["mid", /\b(mid level|midlevel|intermediate|mid)\b/],
];

const SENIORITY_ORDER: readonly OpportunitySeniority[] = [
  "entry",
  "junior",
  "mid",
  "senior",
  "lead",
  "principal",
  "manager",
  "director",
  "executive",
];

export function seniorityRank(level: OpportunitySeniority): number {
  return SENIORITY_ORDER.indexOf(level);
}

export function classifySeniority(title: string): OpportunitySeniority | null {
  const key = foldKey(title);
  const matches = SENIORITY_PATTERNS.filter(([, pattern]) =>
    pattern.test(key),
  ).map(([level]) => level);
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  if (/\b(or|to)\b|\//.test(title))
    return matches.reduce((low, level) =>
      seniorityRank(level) < seniorityRank(low) ? level : low,
    );
  return matches[0];
}

const YEARS_PATTERNS = [
  /\b(\d{1,2})\s*\+?\s*(?:(?:-|to)\s*\d{1,2}\s*)?(?:years?|yrs?|ans|jahre)\b[^.\n]{0,40}?\b(?:experience|expérience|experiencia|erfahrung)\b/i,
  /\b(?:experience|expérience|erfahrung)\b[^.\n]{0,30}?\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|ans|jahre)\b/i,
];

export function extractMinimumYears(text: string | null): number | null {
  if (!text) return null;
  const head = text.slice(0, 8_000);
  for (const pattern of YEARS_PATTERNS) {
    const match = head.match(pattern);
    if (!match) continue;
    const years = Number.parseInt(match[1], 10);
    if (Number.isInteger(years) && years >= 0 && years <= 30) return years;
  }
  return null;
}

const REMOTE =
  /\b(remote|remotely|telecommute|teletravail|work from home|wfh|home based|fully distributed)\b/;
const HYBRID =
  /\b(hybrid|hybride|partially remote|\d days? (in|at) (the )?office)\b/;
const ONSITE =
  /\b(on site|onsite|in office|in person|presentiel|office based|vor ort)\b/;
const NOT_REMOTE = /\b(not remote|no remote|non remote|remote not available)\b/;

export function classifyWorkplace(
  value: string | null | undefined,
): OpportunityWorkplaceMode {
  if (!value) return "unspecified";
  const key = foldKey(value);
  if (NOT_REMOTE.test(key)) return "onsite";
  if (HYBRID.test(key)) return "hybrid";
  if (REMOTE.test(key)) return "remote";
  if (ONSITE.test(key)) return "onsite";
  return "unspecified";
}

const SPONSORSHIP_OFFERED =
  /\b(visa sponsorship (is )?(available|provided|offered)|we (can|will|do) sponsor\w*|sponsorship (is )?available|relocation and visa support)\b/;
const SPONSORSHIP_NOT_OFFERED =
  /\b(no (visa )?sponsorship|(unable|not able) to (provide |offer )?(visa )?sponsor\w*|(cannot|can not|do not|don t|will not|won t) (provide |offer )?(visa )?sponsor\w*|sponsorship (is )?not (available|provided|offered)|without (the need for )?(visa )?sponsorship|must (already )?(have|hold) (the )?right to work)\b/;

export function classifySponsorship(
  text: string | null,
): OpportunitySponsorship {
  if (!text) return "unknown";
  const key = foldKey(text);
  if (SPONSORSHIP_NOT_OFFERED.test(key)) return "not_offered";
  if (SPONSORSHIP_OFFERED.test(key)) return "offered";
  return "unknown";
}

const LANGUAGES: ReadonlyArray<readonly [string, RegExp]> = [
  ["English", /\b(english|anglais|englisch)\b/],
  ["French", /\b(french|francais|franzosisch)\b/],
  ["German", /\b(german|allemand|deutsch)\b/],
  ["Spanish", /\b(spanish|espagnol|spanisch|espanol)\b/],
  ["Portuguese", /\b(portuguese|portugais|portugues)\b/],
  ["Italian", /\b(italian|italien|italiano)\b/],
  ["Dutch", /\b(dutch|neerlandais|nederlands)\b/],
  ["Polish", /\b(polish|polonais)\b/],
  ["Japanese", /\b(japanese|japonais)\b/],
  ["Mandarin", /\b(mandarin|chinese)\b/],
  ["Arabic", /\b(arabic|arabe)\b/],
];

const LANGUAGE_REQUIREMENT =
  /\b(fluent|fluency|native|proficien\w*|business level|working knowledge|bilingual|courant|maitrise|verhandlungssicher|fliessend|required|mandatory)\b/;

export function canonicalLanguage(name: string): string {
  const key = foldKey(name);
  return LANGUAGES.find(([, pattern]) => pattern.test(key))?.[0] ?? name;
}

export function extractLanguages(text: string | null): string[] {
  if (!text) return [];
  const found = new Set<string>();
  for (const line of text.split("\n")) {
    const key = foldKey(line);
    if (!LANGUAGE_REQUIREMENT.test(key)) continue;
    for (const [language, pattern] of LANGUAGES)
      if (pattern.test(key)) found.add(language);
  }
  return [...found];
}

const EDUCATION =
  /\b(bachelor s?|master s?|phd|doctorate|mba|licence|diplome|degree|bsc|msc|ba|ma)\b[^.\n]{0,80}/i;

export function extractEducation(text: string | null): string | null {
  if (!text) return null;
  for (const line of text.split("\n")) {
    if (
      !/\b(degree|bachelor|master|phd|doctorate|diplôme|diplome|licence|mba)\b/i.test(
        line,
      )
    )
      continue;
    const match = line.match(EDUCATION);
    if (match) return match[0].trim().slice(0, 200);
  }
  return null;
}
