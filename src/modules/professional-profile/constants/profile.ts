export const PROFILE_LIMITS = {
  headline: 120,
  title: 120,
  organization: 120,
  location: 120,
  summary: 1000,
  institution: 120,
  qualification: 120,
  fieldOfStudy: 120,
  skill: 60,
  experiences: 20,
  education: 10,
  skills: 50,
  earliestYear: 1950,
  educationYearsAhead: 8,
} as const

export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "freelance",
  "internship",
  "apprenticeship",
  "volunteer",
] as const

export const FACT_ORIGINS = ["manual", "ai_assisted"] as const

export const FACT_VERIFICATION_STATES = ["user_confirmed"] as const

export const PROFILE_SECTIONS = ["headline", "experiences", "education", "skills"] as const

export const PROFILE_ISSUES = [
  "required",
  "text_too_long",
  "invalid_month",
  "invalid_year",
  "unknown_employment_type",
  "end_required",
  "end_before_start",
  "date_in_future",
  "date_too_early",
  "date_too_late",
  "duplicate_entry",
  "duplicate_skill",
  "too_many_entries",
  "history_required",
] as const

export const PROFILE_ERRORS = ["invalid_input", "unauthenticated", "profile_store_unavailable"] as const

export const PROFILE_ENTRY_KINDS = ["experience", "education"] as const

export const ENTRY_PROPOSAL_LIMITS = {
  descriptionMin: 30,
  descriptionMax: 2000,
} as const

export const EXPERIENCE_PROPOSAL_FIELDS = [
  "title",
  "organization",
  "location",
  "employmentType",
  "startMonth",
  "endMonth",
  "summary",
] as const

export const EDUCATION_PROPOSAL_FIELDS = [
  "qualification",
  "institution",
  "fieldOfStudy",
  "startYear",
  "endYear",
] as const

export const ENTRY_PROPOSAL_ERRORS = ["invalid_input", "assist_unavailable", "nothing_found"] as const

export const SKILL_SUGGESTION_LIMITS = {
  queryMax: 60,
  contextRoles: 10,
  results: 8,
} as const

export const FIELDS_OF_STUDY = [
  "education",
  "arts",
  "humanities",
  "languages",
  "social_sciences",
  "journalism",
  "business",
  "law",
  "biology",
  "environment",
  "physical_sciences",
  "mathematics",
  "computing",
  "engineering",
  "manufacturing",
  "architecture",
  "agriculture",
  "veterinary",
  "health",
  "welfare",
  "personal_services",
  "occupational_safety",
  "security",
  "transport",
] as const

export const SKILL_SUGGESTIONS = [
  "Project management",
  "Stakeholder management",
  "Team leadership",
  "Budgeting",
  "Data analysis",
  "Excel",
  "SQL",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Java",
  "C#",
  "Cloud infrastructure",
  "Docker",
  "Kubernetes",
  "Machine learning",
  "UX research",
  "UI design",
  "Figma",
  "Product management",
  "Agile delivery",
  "Scrum",
  "Customer support",
  "Account management",
  "Sales",
  "Negotiation",
  "Digital marketing",
  "SEO",
  "Content writing",
  "Copywriting",
  "Public speaking",
  "Training and coaching",
  "Recruiting",
  "Accounting",
  "Financial modelling",
  "Supply chain",
  "Logistics",
  "Procurement",
  "Quality assurance",
  "Test automation",
  "Cybersecurity",
  "Network administration",
  "Technical writing",
  "Translation",
  "Research",
  "Compliance",
  "Risk management",
  "Healthcare administration",
] as const
