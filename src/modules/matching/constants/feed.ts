import type {
  FeedbackKind,
  MatchOutcome,
  OpportunityUserState,
  SearchRunState,
} from "@/modules/matching/@types";

export const FEED_PARAMS = {
  outcomes: "outcome",
  states: "state",
  minimumScore: "min",
  workplaceModes: "mode",
  countryCodes: "country",
  query: "q",
  onlyNew: "new",
  sort: "sort",
} as const;

export const ALL_OUTCOMES_PARAM = "all";

export const DEFAULT_FEED_OUTCOMES: readonly MatchOutcome[] = [
  "eligible",
  "review",
  "excluded",
];

export const SHOWN_USER_STATES = [
  "saved",
  "applied",
  "dismissed",
] as const satisfies readonly OpportunityUserState[];

export const FEED_SORTS = ["score", "recent"] as const;

export const FEED_QUERY_MAX_LENGTH = 120;

export const FEED_COUNTRY_LIMIT = 30;

export const BAR_FEEDBACK = [
  "saved",
  "interested",
  "not_interested",
  "already_applied",
] as const satisfies readonly FeedbackKind[];

export const MORE_FEEDBACK = [
  "not_relevant",
  "incorrect_match",
  "wrong_location",
  "salary_mismatch",
] as const satisfies readonly FeedbackKind[];

export const SEARCH_POLL_INTERVAL_MS = 2_000;

export const FOLLOW_UP_POLL_INTERVAL_MS = 30_000;

export const ACTIVE_RUN_STATES = [
  "queued",
  "running",
] as const satisfies readonly SearchRunState[];

export const PRESENTED_BATCH_DELAY_MS = 1_500;

export const PRESENTED_VISIBLE_RATIO = 0.6;

export const OVERVIEW_PREVIEW_COUNT = 3;

export const SEARCH_HISTORY_LIMIT = 30;

export const FOLLOW_UP_DELAY_MINUTES = 10;

export const SCORE_BANDS = { strong: 75, fair: 50 } as const;

export const CONFIDENCE_BANDS = { high: 0.75, medium: 0.5 } as const;

export const SEARCH_INPUT_EDITORS = [
  { key: "profile", stage: "professional_knowledge" },
  { key: "objectives", stage: "career_objectives" },
  { key: "geography", stage: "geography" },
] as const;

export const PROVIDER_NAMES: Readonly<Record<string, string>> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  linkedin: "LinkedIn",
  gmail: "Gmail",
  outlook: "Outlook",
};

export const SIGNAL_CODES = [
  "title_match",
  "seniority_match",
  "employment_match",
  "compensation_meets_minimum",
  "industry_match",
  "title_unmatched",
  "compensation_unpublished",
  "compensation_incomparable",
  "seniority_unknown",
  "employment_unknown",
  "compensation_below_target",
  "organization_excluded",
  "keyword_excluded",
  "industry_excluded",
  "seniority_mismatch",
  "employment_mismatch",
  "compensation_below_minimum",
  "matched_location",
  "remote_country_eligible",
  "relocation_willing",
  "work_authorized",
  "sponsorship_offered",
  "location_unknown",
  "workplace_mode_unknown",
  "remote_eligibility_unknown",
  "relocation_to_discuss",
  "sponsorship_unknown",
  "work_authorization_unknown",
  "arrangement_not_accepted",
  "excluded_location",
  "outside_target_area",
  "remote_country_ineligible",
  "sponsorship_not_offered",
  "skill_match",
  "language_requirement_unconfirmed",
  "listing_stale",
  "pay_period_unknown",
  "semantic_role_relevance",
  "transferable_skill",
  "semantic_concern",
  "feedback_organization_declined",
  "feedback_location_declined",
  "feedback_organization_interest",
  "missing_requirement",
] as const;

export const CHIP_CLASS =
  "inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs";

export const CARD_CLASS = "rounded-md bg-card ring-1 ring-foreground/10";

export const INFINITE_SCROLL_ROOT_MARGIN = "600px 0px";

export const EXCERPT_EXPAND_THRESHOLD = 160;

export const FLOATING_BAR = {
  revealAfter: 480,
  directionSlack: 8,
  anchorOffset: 120,
} as const;
