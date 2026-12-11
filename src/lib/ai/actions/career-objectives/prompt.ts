import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export type CareerObjectivesLimits = {
  roles: number
  alternativeTitles: number
  industries: number
  skills: number
}

export type CareerObjectivesPromptInput = {
  headline: string
  roles: readonly { title: string; summary: string; current: boolean }[]
  skills: readonly string[]
  education: readonly string[]
  language: string
  exclude: { titles: readonly string[]; industries: readonly string[]; skills: readonly string[] }
}

export function buildCareerObjectivesInstructions(seniorityLevels: readonly string[], limits: CareerObjectivesLimits) {
  return loadActionPrompt("career-objectives", {
    seniorityLevels: seniorityLevels.join(", "),
    roles: String(limits.roles),
    alternativeTitles: String(limits.alternativeTitles),
    industries: String(limits.industries),
    skills: String(limits.skills),
  })
}

function rolesBlock(roles: CareerObjectivesPromptInput["roles"]) {
  return roles
    .map((role, index) =>
      [
        `Role ${index + 1}${role.current ? " (current)" : ""}: ${role.title || "(no title)"}`,
        role.summary ? `Summary: ${role.summary}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n")
}

export function buildCareerObjectivesPrompt({ headline, roles, skills, education, language, exclude }: CareerObjectivesPromptInput) {
  return [
    `Answer language: ${language}`,
    wrapUntrusted("headline", headline),
    wrapUntrusted("roles", rolesBlock(roles)),
    wrapUntrusted("skills", skills.join("\n")),
    wrapUntrusted("education", education.join("\n")),
    wrapUntrusted("excluded_titles", exclude.titles.join("\n")),
    wrapUntrusted("excluded_industries", exclude.industries.join("\n")),
    wrapUntrusted("excluded_skills", exclude.skills.join("\n")),
  ].join("\n")
}
