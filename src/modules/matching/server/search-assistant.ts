import "server-only"
import { z } from "zod"
import { defineAgentChatTool, respondWithAgentChat, validateAgentChatMessages, type AgentChatCall } from "@/lib/ai/agents/agent-chat"
import { getAssistantLanguageModel } from "@/lib/ai/assistant-ai-center"
import { getPrivateInferenceDecisionForUser } from "@/modules/consent/server/inference-queries"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  CollectionSearchOutput,
  MatchSubject,
  OpportunityCard,
  SearchAssistantError,
  SearchAssistantRequestOptions,
  WebSearchOutput,
} from "@/modules/matching/@types"
import { SEARCH_TERMS_LIMITS } from "@/modules/matching/constants/matching"
import {
  SEARCH_ASSISTANT_INFERENCE,
  SEARCH_ASSISTANT_INSTRUCTIONS,
  SEARCH_ASSISTANT_LIMITS,
  SEARCH_ASSISTANT_SCOPE_LABELS,
} from "@/modules/matching/constants/search-assistant"
import { collectionFiltersOf } from "@/modules/matching/hooks/search-assistant-scope"
import { toMatchSubject } from "@/modules/matching/server/auth-contract"
import { getOpportunityService, getSearchService } from "@/modules/matching/server/matching"
import { searchAssistantOptionsSchema, searchAssistantRequestSchema } from "@/modules/matching/validators/search-assistant"

type SearchAssistantContext = SearchAssistantRequestOptions & { subject: MatchSubject }

const collectionSearchSchema = z.object({
  keyword: z.string().max(SEARCH_ASSISTANT_LIMITS.keywordLength).optional().describe("One short word or phrase matched in offer titles and organization names"),
  workplaceModes: z.array(z.enum(["onsite", "hybrid", "remote"])).max(3).optional(),
  countryCodes: z
    .array(z.string().regex(/^[A-Za-z]{2}$/))
    .max(SEARCH_ASSISTANT_LIMITS.countries)
    .optional()
    .describe("ISO 3166-1 alpha-2 country codes"),
  onlyNew: z.boolean().optional().describe("Only offers the user has not seen yet"),
  minimumScore: z.number().int().min(0).max(100).optional().describe("Minimum relevance from 0 to 100"),
  sort: z.enum(["score", "recent"]).optional(),
})

const webSearchSchema = z.object({
  terms: z
    .array(z.string().min(2).max(SEARCH_TERMS_LIMITS.termLength))
    .min(1)
    .max(5)
    .describe("Short role or skill terms, such as 'frontend engineer' or 'React'"),
})

function itemOf(card: OpportunityCard) {
  return {
    opportunityId: card.opportunityId,
    title: card.title,
    organization: card.organization,
    place: card.places[0] ?? null,
    workplaceMode: card.workplaceMode,
    relevance: card.match.score,
    outcome: card.match.outcome,
  }
}

function createTools({ subject, scope, remoteOnly }: SearchAssistantContext) {
  return {
    search_collection: defineAgentChatTool({
      description: "Search the offers already in the user's Scout collection. Returns the total, the filters applied to the feed, and the best offers.",
      inputSchema: collectionSearchSchema,
      execute: async (input): Promise<CollectionSearchOutput> => {
        const filters = collectionFiltersOf(input, scope, remoteOnly)
        const page = await getOpportunityService().listOpportunities(subject, { ...filters, limit: SEARCH_ASSISTANT_LIMITS.previewItems })
        if (!page.ok) return { ok: false, error: page.error }
        return { ok: true, total: page.value.total, filters, items: page.value.items.map(itemOf) }
      },
    }),
    search_web: defineAgentChatTool({
      description: "Start a Scout discovery run that refreshes its job boards on the web and evaluates new offers with the given terms. Needs the user's approval.",
      inputSchema: webSearchSchema,
      needsUserApproval: true,
      execute: async ({ terms }): Promise<WebSearchOutput> => {
        const run = await getSearchService().requestSearch(subject, { terms })
        if (!run.ok) return { ok: false, error: run.error }
        return { ok: true, runId: run.value.id, terms: [...run.value.terms] }
      },
    }),
  }
}

function instructionsFor({ scope, remoteOnly }: SearchAssistantRequestOptions) {
  const filters = [`Scope chosen by the user: ${SEARCH_ASSISTANT_SCOPE_LABELS[scope]}.`]
  if (remoteOnly) filters.push("The user only wants remote offers.")
  return `${SEARCH_ASSISTANT_INSTRUCTIONS}\n${filters.join(" ")} These filters are applied automatically.`
}

function logCall(call: AgentChatCall) {
  console.info(JSON.stringify({ ...call, at: new Date().toISOString() }))
}

function refuse(error: SearchAssistantError, status: number) {
  return Response.json({ error }, { status })
}

export async function respondWithSearchAssistant(request: Request): Promise<Response> {
  const session = await getCurrentSession()
  if (!session) return refuse("unauthenticated", 401)
  const body = searchAssistantRequestSchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return refuse("invalid_input", 400)
  const messages = await validateAgentChatMessages(body.data.messages, {
    limits: SEARCH_ASSISTANT_LIMITS,
    metadataSchema: searchAssistantOptionsSchema.optional(),
  })
  if (messages === null) return refuse("invalid_input", 400)
  const options = searchAssistantOptionsSchema.parse(messages.findLast((message) => message.role === "user")?.metadata ?? {})
  const subject = toMatchSubject(session)
  const decision = await getPrivateInferenceDecisionForUser(subject.userId, SEARCH_ASSISTANT_INFERENCE)
  if (!decision.allowed) return refuse("ai_not_allowed", 403)
  const model = getAssistantLanguageModel()
  if (model === null) return refuse("assistant_unavailable", 503)
  return respondWithAgentChat({
    agent: "opportunity_search",
    model,
    instructions: instructionsFor(options),
    tools: createTools({ subject, ...options }),
    messages,
    untrustedTag: "user_request",
    limits: SEARCH_ASSISTANT_LIMITS,
    abortSignal: request.signal,
    onCall: logCall,
  })
}
