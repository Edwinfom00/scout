export const OPPORTUNITY_WORKPLACE_MODES = ["onsite", "hybrid", "remote", "unspecified"] as const

export const OPPORTUNITY_SPONSORSHIP_STATES = ["offered", "not_offered", "unknown"] as const

export const LOCATION_FIT_OUTCOMES = ["eligible", "review", "excluded"] as const

export const LOCATION_FIT_REASONS = [
  "matched_location",
  "remote_country_eligible",
  "relocation_willing",
  "work_authorized",
  "sponsorship_offered",
] as const

export const LOCATION_FIT_CONDITIONS = [
  "location_unknown",
  "workplace_mode_unknown",
  "remote_eligibility_unknown",
  "relocation_to_discuss",
  "sponsorship_unknown",
] as const

export const LOCATION_FIT_CONCERNS = ["work_authorization_unknown", "workplace_mode_unknown"] as const

export const LOCATION_FIT_EXCLUSIONS = [
  "arrangement_not_accepted",
  "excluded_location",
  "outside_target_area",
  "remote_country_ineligible",
  "sponsorship_not_offered",
  "sponsorship_unknown",
] as const
