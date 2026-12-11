export const CAREER_OBJECTIVES_DRAFT_STORAGE_KEY =
  "scout.onboarding.career-objectives-draft";

export const CAREER_OBJECTIVES_DRAFT_DEFAULTS = {
  priority: "primary",
  period: "year",
  unpublished: "review",
  employmentTypes: ["full_time"],
} as const;

export const CAREER_OBJECTIVES_AUTOSAVE_DELAY_MS = 400;
