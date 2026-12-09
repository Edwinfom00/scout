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

export const RESUME_TEMPLATES = {
  classic: {
    version: 1,
    sections: ["summary", "experiences", "education", "projects", "certifications", "skills", "languages", "links"],
    accent: [0.15, 0.15, 0.15],
    nameSize: 22,
    headingSize: 11,
    bodySize: 10,
    lineGap: 1.35,
    sectionGap: 14,
    uppercaseHeadings: true,
    headingRule: true,
    skillsInline: true,
  },
  modern: {
    version: 1,
    sections: ["summary", "skills", "experiences", "projects", "education", "certifications", "languages", "links"],
    accent: [0.11, 0.33, 0.73],
    nameSize: 24,
    headingSize: 12,
    bodySize: 10,
    lineGap: 1.4,
    sectionGap: 16,
    uppercaseHeadings: false,
    headingRule: true,
    skillsInline: true,
  },
  compact: {
    version: 1,
    sections: ["summary", "experiences", "education", "skills", "projects", "certifications", "languages", "links"],
    accent: [0.2, 0.2, 0.2],
    nameSize: 18,
    headingSize: 10,
    bodySize: 9,
    lineGap: 1.25,
    sectionGap: 10,
    uppercaseHeadings: true,
    headingRule: false,
    skillsInline: true,
  },
} as const satisfies Record<
  (typeof RESUME_TEMPLATE_KEYS)[number],
  {
    version: number
    sections: readonly (typeof RESUME_SECTIONS)[number][]
    accent: readonly [number, number, number]
    nameSize: number
    headingSize: number
    bodySize: number
    lineGap: number
    sectionGap: number
    uppercaseHeadings: boolean
    headingRule: boolean
    skillsInline: boolean
  }
>

export const RESUME_LABELS = {
  en: {
    sections: {
      summary: "Profile",
      experiences: "Experience",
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
  },
  fr: {
    sections: {
      summary: "Profil",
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
