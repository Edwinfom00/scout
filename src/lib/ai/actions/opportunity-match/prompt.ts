import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export type OpportunityMatchLimits = {
  transferableSkills: number
  concerns: number
  concernLength: number
  quotes: number
  quoteLength: number
}

export type OpportunityMatchPromptInput = {
  targets: readonly string[]
  skills: readonly string[]
  title: string
  posting: string
}

export function buildOpportunityMatchInstructions(limits: OpportunityMatchLimits) {
  return loadActionPrompt("opportunity-match", {
    transferableSkills: String(limits.transferableSkills),
    concerns: String(limits.concerns),
    concernLength: String(limits.concernLength),
    quotes: String(limits.quotes),
    quoteLength: String(limits.quoteLength),
  })
}

export function buildOpportunityMatchPrompt({ targets, skills, title, posting }: OpportunityMatchPromptInput) {
  return [
    wrapUntrusted("targets", targets.join("\n")),
    wrapUntrusted("skills", skills.join("\n")),
    wrapUntrusted("posting_title", title),
    wrapUntrusted("posting", posting),
  ].join("\n")
}
