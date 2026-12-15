import { z } from "zod"
import type { MatchSubject, MatchingResult } from "@/modules/matching/@types"
import { FEEDBACK_KINDS, MATCH_OUTCOMES } from "@/modules/matching/constants/matching"
import type { OpportunityService } from "@/modules/matching/server/opportunity-service"
import type { SearchService } from "@/modules/matching/server/search-service"

export const AGENT_OPERATION_NAMES = [
  "plan_job_search",
  "start_discovery_run",
  "get_discovery_status",
  "resume_discovery_run",
  "list_new_opportunities",
  "explain_opportunity_match",
  "record_opportunity_feedback",
  "get_search_history",
  "get_learned_preferences",
  "get_discovery_statistics",
] as const

export type AgentOperationName = (typeof AGENT_OPERATION_NAMES)[number]

export type AgentOperation = {
  name: AgentOperationName
  description: string
  inputSchema: z.ZodType
  effect: "read" | "internal_write"
  run(subject: MatchSubject, input: unknown): Promise<MatchingResult<unknown>>
}

const empty = z.strictObject({})

const runId = z.strictObject({ runId: z.uuid() })

export function createAgentOperations(search: SearchService, opportunities: OpportunityService): readonly AgentOperation[] {
  return [
    {
      name: "plan_job_search",
      description: "Preview what a discovery run would search for: role terms, countries, remote scope, excluded organizations, learned signals, and whether preferences changed since the last run. Runs nothing.",
      inputSchema: empty,
      effect: "read",
      run: (subject) => search.previewPlan(subject),
    },
    {
      name: "start_discovery_run",
      description: "Start a discovery run that refreshes shared sources and evaluates opportunities against the user's confirmed profile and preferences. Optional extra search terms narrow candidates. No external side effects.",
      inputSchema: z.strictObject({ terms: z.array(z.string().min(2).max(60)).max(10).optional() }),
      effect: "internal_write",
      run: (subject, input) => search.requestSearch(subject, input),
    },
    {
      name: "get_discovery_status",
      description: "Read the state, counters, and failure of one of the user's discovery runs.",
      inputSchema: runId,
      effect: "read",
      run: (subject, input) => opportunities.searchStatus(subject, input),
    },
    {
      name: "resume_discovery_run",
      description: "Resume a partial, budget-paused, or interrupted discovery run from its last checkpoint.",
      inputSchema: runId,
      effect: "internal_write",
      run: async (subject, input) => {
        const parsed = runId.safeParse(input)
        return parsed.success ? search.resumeSearch(subject, parsed.data.runId) : { ok: false, error: "invalid_input" }
      },
    },
    {
      name: "list_new_opportunities",
      description: "List evaluated opportunities for the user, best first, with match reasons, concerns, freshness, and provenance.",
      inputSchema: z.strictObject({
        outcomes: z.array(z.enum(MATCH_OUTCOMES)).optional(),
        minimumScore: z.number().int().min(0).max(100).optional(),
        onlyNew: z.boolean().optional(),
        limit: z.number().int().min(1).max(20).optional(),
        cursor: z.string().max(200).nullable().optional(),
      }),
      effect: "read",
      run: (subject, input) => opportunities.listOpportunities(subject, input),
    },
    {
      name: "explain_opportunity_match",
      description: "Explain one opportunity's match: score components, positive signals, missing requirements, mismatches, concerns, and evidence quoted from the posting.",
      inputSchema: z.strictObject({ opportunityId: z.uuid() }),
      effect: "read",
      run: (subject, input) => opportunities.getOpportunity(subject, input),
    },
    {
      name: "record_opportunity_feedback",
      description: "Record feedback the user explicitly gave about an opportunity. Use only for a reaction the user stated, never for an inferred one.",
      inputSchema: z.strictObject({ opportunityId: z.uuid(), kind: z.enum(FEEDBACK_KINDS) }),
      effect: "internal_write",
      run: (subject, input) => opportunities.recordFeedback(subject, input),
    },
    {
      name: "get_search_history",
      description: "List the user's previous discovery runs with their outcomes.",
      inputSchema: z.strictObject({ limit: z.number().int().min(1).max(50).optional() }),
      effect: "read",
      run: (subject, input) => opportunities.searchHistory(subject, input),
    },
    {
      name: "get_learned_preferences",
      description: "List the preference signals learned from the user's feedback, each with the feedback that produced it.",
      inputSchema: empty,
      effect: "read",
      run: (subject) => opportunities.learnedSignals(subject),
    },
    {
      name: "get_discovery_statistics",
      description: "Read index coverage, the user's match counts, and autonomous time used this week.",
      inputSchema: empty,
      effect: "read",
      run: (subject) => opportunities.statistics(subject),
    },
  ]
}
