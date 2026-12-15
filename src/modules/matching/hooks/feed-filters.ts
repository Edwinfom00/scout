import { getSearchParam, type SearchParams } from "@/lib/search-params";
import type {
  MatchOutcome,
  OpportunityFeedFilters,
} from "@/modules/matching/@types";
import {
  ALL_OUTCOMES_PARAM,
  DEFAULT_FEED_OUTCOMES,
  FEED_COUNTRY_LIMIT,
  FEED_PARAMS,
  FEED_QUERY_MAX_LENGTH,
} from "@/modules/matching/constants/feed";
import {
  MATCH_OUTCOMES,
  OPPORTUNITY_USER_STATES,
} from "@/modules/matching/constants/matching";
import { OPPORTUNITY_WORKPLACE_MODES } from "@/modules/opportunity-index/constants/opportunity";

export const DEFAULT_FEED_FILTERS: OpportunityFeedFilters = {
  outcomes: DEFAULT_FEED_OUTCOMES,
  states: [],
  minimumScore: 0,
  workplaceModes: [],
  countryCodes: [],
  query: null,
  onlyNew: false,
  sort: "score",
};

const COUNTRY_CODE = /^[A-Z]{2}$/;

function listOf(value: string | undefined) {
  if (value === undefined) return [];
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

function pick<T extends string>(
  values: readonly string[],
  allowed: readonly T[],
): T[] {
  return allowed.filter((item) => values.includes(item));
}

function sameMembers(left: readonly string[], right: readonly string[]) {
  return (
    left.length === right.length && left.every((item) => right.includes(item))
  );
}

function parseOutcomes(value: string | undefined): readonly MatchOutcome[] {
  if (value === undefined) return DEFAULT_FEED_OUTCOMES;
  if (value === ALL_OUTCOMES_PARAM) return [];
  const outcomes = pick(listOf(value), MATCH_OUTCOMES);
  return outcomes.length > 0 ? outcomes : DEFAULT_FEED_OUTCOMES;
}

function parseScore(value: string | undefined) {
  const score = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, score));
}

function parseQuery(value: string | undefined) {
  const query = (value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, FEED_QUERY_MAX_LENGTH);
  return query === "" ? null : query;
}

export function parseFeedFilters(params: SearchParams): OpportunityFeedFilters {
  const read = (key: string) => getSearchParam(params, key);
  return {
    outcomes: parseOutcomes(read(FEED_PARAMS.outcomes)),
    states: pick(listOf(read(FEED_PARAMS.states)), OPPORTUNITY_USER_STATES),
    minimumScore: parseScore(read(FEED_PARAMS.minimumScore)),
    workplaceModes: pick(
      listOf(read(FEED_PARAMS.workplaceModes)),
      OPPORTUNITY_WORKPLACE_MODES,
    ),
    countryCodes: listOf(read(FEED_PARAMS.countryCodes))
      .map((code) => code.toUpperCase())
      .filter((code) => COUNTRY_CODE.test(code))
      .slice(0, FEED_COUNTRY_LIMIT),
    query: parseQuery(read(FEED_PARAMS.query)),
    onlyNew: read(FEED_PARAMS.onlyNew) === "1",
    sort: read(FEED_PARAMS.sort) === "recent" ? "recent" : "score",
  };
}

export function feedFiltersToSearchParams(
  filters: OpportunityFeedFilters,
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.outcomes.length === 0)
    params.set(FEED_PARAMS.outcomes, ALL_OUTCOMES_PARAM);
  else if (!sameMembers(filters.outcomes, DEFAULT_FEED_OUTCOMES))
    params.set(
      FEED_PARAMS.outcomes,
      pick(filters.outcomes, MATCH_OUTCOMES).join(","),
    );
  if (filters.states.length > 0)
    params.set(
      FEED_PARAMS.states,
      pick(filters.states, OPPORTUNITY_USER_STATES).join(","),
    );
  if (filters.minimumScore > 0)
    params.set(FEED_PARAMS.minimumScore, String(filters.minimumScore));
  if (filters.workplaceModes.length > 0)
    params.set(
      FEED_PARAMS.workplaceModes,
      pick(filters.workplaceModes, OPPORTUNITY_WORKPLACE_MODES).join(","),
    );
  if (filters.countryCodes.length > 0)
    params.set(FEED_PARAMS.countryCodes, filters.countryCodes.join(","));
  if (filters.query) params.set(FEED_PARAMS.query, filters.query);
  if (filters.onlyNew) params.set(FEED_PARAMS.onlyNew, "1");
  if (filters.sort !== "score") params.set(FEED_PARAMS.sort, filters.sort);
  return params;
}

export function feedFiltersKey(filters: OpportunityFeedFilters) {
  return feedFiltersToSearchParams(filters).toString();
}

export function toListInput(
  filters: OpportunityFeedFilters,
  cursor: string | null,
  limit: number,
) {
  return {
    outcomes: [...filters.outcomes],
    states: [...filters.states],
    minimumScore: filters.minimumScore,
    workplaceModes: [...filters.workplaceModes],
    countryCodes: [...filters.countryCodes],
    query: filters.query,
    onlyNew: filters.onlyNew,
    sort: filters.sort,
    cursor,
    limit,
  };
}

export function activeFilterCount(filters: OpportunityFeedFilters) {
  return [
    !sameMembers(filters.outcomes, DEFAULT_FEED_OUTCOMES),
    filters.states.length > 0,
    filters.minimumScore > 0,
    filters.workplaceModes.length > 0,
    filters.countryCodes.length > 0,
    filters.onlyNew,
  ].filter(Boolean).length;
}

export function toggleMember<T extends string>(
  values: readonly T[],
  value: T,
): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}
