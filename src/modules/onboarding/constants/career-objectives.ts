export const CAREER_OBJECTIVES_DRAFT_STORAGE_KEY =
  "scout.onboarding.career-objectives-draft";

export const CAREER_OBJECTIVES_DRAFT_DEFAULTS = {
  priority: "primary",
  period: "year",
  unpublished: "review",
  employmentTypes: ["full_time"],
} as const;

export const CAREER_OBJECTIVES_AUTOSAVE_DELAY_MS = 400;

export const CAREER_OBJECTIVES_SECTION_IDS = {
  roles: "career-roles",
  contract: "career-contract",
  pay: "career-pay",
  focus: "career-focus",
  exclusions: "career-exclusions",
} as const;
