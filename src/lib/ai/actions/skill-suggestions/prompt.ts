import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export type SkillSuggestionLimits = {
  queryResults: number
  profileResults: number
}

export type SkillSuggestionPromptInput = {
  query: string
  headline: string
  roles: readonly { title: string; summary: string }[]
  education: readonly { qualification: string; fieldOfStudy: string }[]
  exclude: readonly string[]
}

export function buildSkillSuggestionInstructions({ queryResults, profileResults }: SkillSuggestionLimits) {
  return loadActionPrompt("skill-suggestions", {
    queryResults: String(queryResults),
    profileResults: String(profileResults),
  })
}

function rolesBlock(roles: SkillSuggestionPromptInput["roles"]) {
  return roles
    .map((role, index) =>
      [`Role ${index + 1}: ${role.title || "(no title)"}`, role.summary ? `Summary: ${role.summary}` : ""]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n")
}

function educationBlock(education: SkillSuggestionPromptInput["education"]) {
  return education
    .map((entry) => [entry.qualification, entry.fieldOfStudy].filter(Boolean).join(", "))
    .join("\n")
}

export function buildSkillSuggestionPrompt({ query, headline, roles, education, exclude }: SkillSuggestionPromptInput) {
  return [
    wrapUntrusted("query", query),
    wrapUntrusted("headline", headline),
    wrapUntrusted("roles", rolesBlock(roles)),
    wrapUntrusted("education", educationBlock(education)),
    wrapUntrusted("excluded", exclude.join("\n")),
  ].join("\n")
}
