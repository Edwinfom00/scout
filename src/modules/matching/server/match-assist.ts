import { z } from "zod"
import type { MatchProfile, SemanticAnalysis } from "@/modules/matching/@types"
import { MATCH_ANALYSIS_PROMPT_VERSION, MATCH_ASSIST_LIMITS } from "@/modules/matching/constants/matching"
import type { PublishedOpportunity } from "@/modules/opportunity-index/@types"
import { foldKey } from "@/modules/opportunity-index/server/normalization/text"

export const matchAnalysisSchema = z.object({
  roleRelevance: z.number().min(0).max(1),
  transferableSkills: z.array(z.string().max(80)).max(MATCH_ASSIST_LIMITS.transferableSkills * 2),
  concerns: z.array(z.string().max(MATCH_ASSIST_LIMITS.concernLength * 2)).max(MATCH_ASSIST_LIMITS.concerns * 2),
  quotes: z.array(z.string().max(MATCH_ASSIST_LIMITS.quoteLength * 2)).max(MATCH_ASSIST_LIMITS.quotes * 2),
})

export type MatchAnalysisOutput = z.infer<typeof matchAnalysisSchema>

export type MatchAssistInput = {
  targets: readonly string[]
  skills: readonly string[]
  title: string
  posting: string
}

export type MatchAssistUsage = { inputTokens: number | null; outputTokens: number | null }

export type MatchAssistModel = {
  modelKey: string
  analyze(input: MatchAssistInput): Promise<{ output: unknown; usage: MatchAssistUsage }>
}

function normalizeSpace(value: string) {
  return value.replace(/\s+/g, " ").trim()
}

export function assistInputFor(profile: MatchProfile, opportunity: PublishedOpportunity): MatchAssistInput {
  return {
    targets: profile.objectives.roles.map((role) => [role.title, ...role.alternativeTitles].join(" / ")),
    skills: profile.skills.slice(0, 60),
    title: opportunity.facts.title,
    posting: (opportunity.facts.descriptionText ?? "").slice(0, MATCH_ASSIST_LIMITS.descriptionCharacters),
  }
}

export function groundAnalysis(
  raw: unknown,
  input: MatchAssistInput,
  modelKey: string,
): SemanticAnalysis | null {
  const parsed = matchAnalysisSchema.safeParse(raw)
  if (!parsed.success) return null
  const posting = normalizeSpace(input.posting)
  const ownSkills = new Map(input.skills.map((skill) => [foldKey(skill), skill]))
  const transferableSkills = [
    ...new Set(parsed.data.transferableSkills.map((skill) => ownSkills.get(foldKey(skill))).filter((skill): skill is string => skill !== undefined)),
  ].slice(0, MATCH_ASSIST_LIMITS.transferableSkills)
  const quotes = parsed.data.quotes
    .map(normalizeSpace)
    .filter((quote) => quote.length >= 12 && quote.length <= MATCH_ASSIST_LIMITS.quoteLength && posting.includes(quote))
    .slice(0, MATCH_ASSIST_LIMITS.quotes)
  const concerns = parsed.data.concerns
    .map(normalizeSpace)
    .filter((concern) => concern.length > 0 && concern.length <= MATCH_ASSIST_LIMITS.concernLength)
    .slice(0, MATCH_ASSIST_LIMITS.concerns)
  const relevance = quotes.length === 0 ? Math.min(parsed.data.roleRelevance, 0.5) : parsed.data.roleRelevance
  return {
    roleRelevance: Math.round(relevance * 100) / 100,
    transferableSkills,
    concerns,
    quotes,
    promptVersion: MATCH_ANALYSIS_PROMPT_VERSION,
    modelKey,
  }
}
