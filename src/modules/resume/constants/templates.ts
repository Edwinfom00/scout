import type { ResumeTemplateDesign } from "@/modules/resume/@types"

export const RESUME_SECTIONS = [
  "summary",
  "experiences",
  "projects",
  "education",
  "certifications",
  "skills",
  "languages",
  "links",
] as const

export const RESUME_TEMPLATE_KEYS = ["classic", "modern", "compact"] as const

export const DEFAULT_RESUME_TEMPLATE_KEY = "classic" as const

const CLASSIC_DESIGN = {
  page: { marginTop: 36, marginBottom: 36, marginLeft: 45, marginRight: 45 },
  lineHeight: 1.1566,
  firstLineAscent: 0.88,
  colors: { text: [0.102, 0.102, 0.102], muted: [0.333, 0.333, 0.333], accent: [0.122, 0.22, 0.392] },
  type: { name: 20.04, headline: 11.04, contact: 9, heading: 12, title: 11.04, minorTitle: 10.56, body: 9.96 },
  spacing: {
    headline: 2.71,
    contact: 6.39,
    section: 13.5,
    afterHeading: 12.3,
    subtitle: 1.08,
    meta: 0.12,
    role: 0.96,
    firstItem: 3.96,
    projectFirstItem: 2.04,
    item: 1.98,
    group: 2.46,
    entry: 7.87,
    minorEntry: 6.63,
  },
  heading: { uppercase: true, rule: { offset: 6.48, width: 0.72, overshoot: 1.44 } },
  bullet: { markerOffset: 6, textIndent: 15.96 },
  dates: { style: "numeric", rightInset: 54.08, gap: 12 },
  contactSeparator: " | ",
  links: "header",
} as const satisfies ResumeTemplateDesign

const MODERN_DESIGN = {
  ...CLASSIC_DESIGN,
  page: { marginTop: 42, marginBottom: 40, marginLeft: 50, marginRight: 50 },
  lineHeight: 1.2,
  colors: { text: [0.1, 0.1, 0.1], muted: [0.38, 0.38, 0.38], accent: [0.11, 0.33, 0.73] },
  type: { name: 24, headline: 11.5, contact: 9, heading: 12, title: 11, minorTitle: 10.5, body: 10 },
  spacing: { ...CLASSIC_DESIGN.spacing, headline: 3.5, contact: 6.5, section: 15.5, afterHeading: 13, entry: 9, minorEntry: 7 },
  heading: { uppercase: false, rule: { offset: 6, width: 0.6, overshoot: 0 } },
  dates: { style: "short_month", rightInset: 0, gap: 12 },
} as const satisfies ResumeTemplateDesign

const COMPACT_DESIGN = {
  ...CLASSIC_DESIGN,
  page: { marginTop: 34, marginBottom: 34, marginLeft: 42, marginRight: 42 },
  lineHeight: 1.15,
  type: { name: 20, headline: 10.5, contact: 8.75, heading: 11, title: 10.5, minorTitle: 10, body: 9.5 },
  spacing: {
    ...CLASSIC_DESIGN.spacing,
    headline: 2.5,
    contact: 5,
    section: 11,
    afterHeading: 10.5,
    firstItem: 3,
    projectFirstItem: 2,
    item: 1.5,
    group: 2,
    entry: 6.5,
    minorEntry: 5,
  },
  heading: { uppercase: true, rule: { offset: 5.5, width: 0.6, overshoot: 1 } },
  dates: { style: "numeric", rightInset: 0, gap: 10 },
} as const satisfies ResumeTemplateDesign

export const RESUME_TEMPLATES = {
  classic: {
    version: 2,
    sections: ["summary", "experiences", "projects", "education", "certifications", "skills", "languages", "links"],
    design: CLASSIC_DESIGN,
  },
  modern: {
    version: 1,
    sections: ["summary", "skills", "experiences", "projects", "education", "certifications", "languages", "links"],
    design: MODERN_DESIGN,
  },
  compact: {
    version: 1,
    sections: ["summary", "experiences", "education", "skills", "projects", "certifications", "languages", "links"],
    design: COMPACT_DESIGN,
  },
} as const satisfies Record<
  (typeof RESUME_TEMPLATE_KEYS)[number],
  {
    version: number
    sections: readonly (typeof RESUME_SECTIONS)[number][]
    design: ResumeTemplateDesign
  }
>

export const RESUME_LABELS = {
  en: {
    sections: {
      summary: "Professional Profile",
      experiences: "Work Experience",
      projects: "Projects",
      education: "Education",
      certifications: "Certifications",
      skills: "Skills",
      languages: "Languages",
      links: "Links",
    },
    present: "Present",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    employmentTypes: {
      full_time: "Full-time",
      part_time: "Part-time",
      contract: "Contract",
      freelance: "Freelance",
      internship: "Internship",
      apprenticeship: "Apprenticeship",
      volunteer: "Volunteer",
    },
    languageLevels: {
      native: "Native",
      fluent: "Fluent",
      professional: "Professional",
      conversational: "Conversational",
      basic: "Basic",
    },
    linkKinds: {
      linkedin: "LinkedIn",
      github: "GitHub",
      portfolio: "Portfolio",
      website: "Website",
    },
    issued: "Issued",
    expires: "Expires",
    role: "Role",
    technologies: "Technologies",
    credential: "Credential",
  },
  fr: {
    sections: {
      summary: "Profil professionnel",
      experiences: "Expérience professionnelle",
      projects: "Projets",
      education: "Formation",
      certifications: "Certifications",
      skills: "Compétences",
      languages: "Langues",
      links: "Liens",
    },
    present: "Aujourd’hui",
    months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    employmentTypes: {
      full_time: "Temps plein",
      part_time: "Temps partiel",
      contract: "Contrat",
      freelance: "Indépendant",
      internship: "Stage",
      apprenticeship: "Alternance",
      volunteer: "Bénévolat",
    },
    languageLevels: {
      native: "Langue maternelle",
      fluent: "Courant",
      professional: "Professionnel",
      conversational: "Conversationnel",
      basic: "Notions",
    },
    linkKinds: {
      linkedin: "LinkedIn",
      github: "GitHub",
      portfolio: "Portfolio",
      website: "Site web",
    },
    issued: "Obtenue",
    expires: "Expire",
    role: "Rôle",
    technologies: "Technologies",
    credential: "Justificatif",
  },
} as const

export const RESUME_CLAIM_ESCALATION_GROUPS = [
  ["led", "lead", "leads", "leading", "leader", "headed", "heads", "head of", "directed", "directs", "directing", "dirige", "dirigeait", "pilote", "encadre", "encadrement", "responsable"],
  ["managed", "manage", "manages", "managing", "manager", "management", "gere", "gerait", "gestion", "supervised", "supervises", "supervise", "supervising", "supervision"],
  ["senior", "principal", "chief", "director", "directeur", "directrice", "vp", "vice president", "head", "chef", "executive"],
  ["founded", "founder", "co-founded", "fonde", "fondateur", "fondatrice", "owner", "proprietaire"],
  ["award", "awarded", "prize", "prix", "recompense", "laureat", "winner"],
  ["increased", "increase", "increases", "increasing", "grew", "grow", "grows", "augmente", "hausse", "boosted", "doubled", "tripled", "double", "triple"],
  ["reduced", "reduce", "reduces", "reducing", "cut", "cuts", "cutting", "reduit", "baisse", "diminue", "saved", "saves", "economise"],
  ["improved", "improve", "improves", "improving", "ameliore", "optimized", "optimise", "accelerated", "accelere"],
  ["expert", "expertise", "specialist", "specialiste", "certified", "certifie"],
] as const
