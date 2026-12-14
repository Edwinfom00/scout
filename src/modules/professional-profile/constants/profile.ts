export const PROFILE_LIMITS = {
  headline: 120,
  title: 120,
  organization: 120,
  location: 120,
  summary: 2000,
  institution: 120,
  qualification: 120,
  fieldOfStudy: 120,
  skill: 60,
  experiences: 20,
  education: 10,
  skills: 50,
  earliestYear: 1950,
  educationYearsAhead: 8,
  profileSummary: 2000,
  url: 300,
  links: 6,
  projects: 15,
  projectName: 120,
  projectRole: 120,
  projectSkills: 10,
  languages: 12,
  language: 60,
  certifications: 20,
  certificationName: 160,
  issuer: 120,
  certificationYearsAhead: 50,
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

export const FACT_ORIGINS = ["manual", "ai_assisted", "cv_import"] as const

export const FACT_VERIFICATION_STATES = ["user_confirmed"] as const

export const PROFILE_SECTIONS = [
  "headline",
  "summary",
  "experiences",
  "education",
  "skills",
  "projects",
  "languages",
  "certifications",
  "links",
] as const

export const OPTIONAL_PROFILE_SECTIONS = ["summary", "projects", "languages", "certifications", "links"] as const

export const LINK_KINDS = ["linkedin", "github", "portfolio", "website"] as const

export const LANGUAGE_LEVELS = ["native", "fluent", "professional", "conversational", "basic"] as const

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
  "invalid_url",
] as const

export const PROFILE_ERRORS = ["invalid_input", "unauthenticated", "profile_store_unavailable"] as const

export const PROFILE_ENTRY_KINDS = ["experience", "education", "project", "certification", "about", "languages"] as const

export const SECTION_ENTRY_KINDS = ["project", "certification", "about", "languages"] as const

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

export const PROJECT_PROPOSAL_FIELDS = ["name", "role", "url", "startMonth", "endMonth", "summary", "skills"] as const

export const CERTIFICATION_PROPOSAL_FIELDS = ["name", "issuer", "issueMonth", "expiryMonth", "credentialUrl"] as const

export const ABOUT_PROPOSAL_FIELDS = ["headline", "summary"] as const

export const LANGUAGES_PROPOSAL_FIELDS = ["level"] as const

export const CV_IMPORT_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  maxPages: 10,
  maxTextChars: 30_000,
  minTextChars: 120,
  fileName: 120,
  concurrency: 3,
  staleAfterMs: 5 * 60 * 1000,
  retentionMs: 24 * 60 * 60 * 1000,
} as const

export const CV_IMPORT_STATUSES = ["reading", "extracting", "ready", "failed"] as const

export const CV_IMPORT_ACTIVE_STATUSES = ["reading", "extracting"] as const

export const CV_IMPORT_SECTIONS = [
  "profile",
  "experiences",
  "education",
  "skills",
  "projects",
  "languages",
  "certifications",
  "links",
] as const

export const CV_SECTION_STATES = ["pending", "done", "empty", "failed"] as const

export const CV_IMPORT_FAILURES = [
  "unreadable_pdf",
  "no_text_layer",
  "too_many_pages",
  "extraction_failed",
  "nothing_found",
  "interrupted",
] as const

export const CV_IMPORT_ERRORS = [
  "invalid_file",
  "not_a_pdf",
  "file_too_large",
  "import_in_progress",
  "rate_limited",
  "assist_not_configured",
  "store_unavailable",
] as const

export const ENTRY_PROPOSAL_ERRORS = ["invalid_input", "assist_unavailable", "nothing_found"] as const

export const SKILL_SUGGESTION_LIMITS = {
  queryMax: 60,
  contextRoles: 10,
  contextEducation: 5,
  contextSummary: 600,
  reasonMax: 120,
  queryResults: 8,
  profileResults: 12,
} as const

export const SKILL_KINDS = ["hard", "soft"] as const

export const SKILL_BASES = ["stated", "related"] as const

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
  "Budgeting",
  "Data analysis",
  "Data visualization",
  "Excel",
  "Power BI",
  "Tableau",
  "SQL",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Java",
  "C#",
  "PHP",
  "Go",
  "REST APIs",
  "PostgreSQL",
  "Git",
  "AWS",
  "Microsoft Azure",
  "Google Cloud",
  "Cloud infrastructure",
  "Docker",
  "Kubernetes",
  "CI/CD",
  "Linux",
  "Machine learning",
  "UX research",
  "UI design",
  "Figma",
  "Product management",
  "Agile delivery",
  "Scrum",
  "Jira",
  "Customer support",
  "Account management",
  "Sales",
  "CRM",
  "Salesforce",
  "Digital marketing",
  "SEO",
  "Google Analytics",
  "Content writing",
  "Copywriting",
  "Recruiting",
  "Accounting",
  "Financial modelling",
  "Supply chain",
  "Logistics",
  "Procurement",
  "Inventory management",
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
  "Patient care",
  "Event planning",
] as const

export const SOFT_SKILL_SUGGESTIONS = [
  "Communication",
  "Team leadership",
  "Teamwork",
  "Problem solving",
  "Critical thinking",
  "Adaptability",
  "Time management",
  "Attention to detail",
  "Negotiation",
  "Public speaking",
  "Training and coaching",
  "Mentoring",
  "Decision making",
  "Creativity",
  "Conflict resolution",
  "Customer focus",
] as const
