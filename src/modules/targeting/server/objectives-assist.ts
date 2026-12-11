import "server-only"
import { createCareerObjectivesAction } from "@/lib/ai/actions/career-objectives"
import { getAssistantAi } from "@/lib/ai/assistant-ai-center"
import { getProfileAssistEnv } from "@/lib/server-env"
import type { ObjectivesModel, ObjectivesSuggestionResult } from "@/modules/targeting/@types"
import {
  CAREER_OBJECTIVES_LIMITS,
  OBJECTIVES_ASSIST_LIMITS,
  SENIORITY_LEVELS,
} from "@/modules/targeting/constants/objectives"
import { logObjectivesAssistFailure } from "@/modules/targeting/server/targeting-events"
import {
  groundObjectivesSuggestion,
  modelObjectivesSchema,
  objectivesAssistRequestSchema,
} from "@/modules/targeting/validators/objectives-assist"

const WINDOW_MS = 60 * 60 * 1000

export const suggestCareerObjectivesAction = createCareerObjectivesAction({
  schema: modelObjectivesSchema,
  seniorityLevels: SENIORITY_LEVELS,
  limits: {
    roles: OBJECTIVES_ASSIST_LIMITS.roles,
    alternativeTitles: CAREER_OBJECTIVES_LIMITS.alternativeTitles,
    industries: OBJECTIVES_ASSIST_LIMITS.industries,
    skills: OBJECTIVES_ASSIST_LIMITS.skills,
  },
})

export function createObjectivesRequestLimiter(maxPerWindow: number, clock: () => number = Date.now) {
  const requests = new Map<string, number[]>()
  return function tryAcquire(userId: string): boolean {
    const now = clock()
    const recent = (requests.get(userId) ?? []).filter((at) => now - at < WINDOW_MS)
    const allowed = recent.length < maxPerWindow
    if (allowed) recent.push(now)
    requests.set(userId, recent)
    return allowed
  }
}

type ObjectivesAssistOptions = {
  model: ObjectivesModel
  limiter: (userId: string) => boolean
  onFailure?: (error: unknown) => void
}

export function createObjectivesAssist({ model, limiter, onFailure = () => undefined }: ObjectivesAssistOptions) {
  return async function suggest(userId: string, input: unknown): Promise<ObjectivesSuggestionResult> {
    const request = objectivesAssistRequestSchema.safeParse(input)
    if (!request.success) return { ok: false, error: "invalid_input" }
    if (!limiter(userId)) return { ok: false, error: "rate_limited" }
    let output: unknown
    try {
      output = await model.suggest(request.data)
    } catch (error) {
      onFailure(error)
      return { ok: false, error: "assist_unavailable" }
    }
    const suggestion = groundObjectivesSuggestion(output, request.data)
    if (suggestion === null) return { ok: false, error: "assist_unavailable" }
    const empty = suggestion.roles.length + suggestion.industries.length + suggestion.skills.length === 0
    return empty ? { ok: false, error: "nothing_found" } : { ok: true, value: suggestion }
  }
}

let configured: ReturnType<typeof createObjectivesAssist> | null | undefined

function getObjectivesAssist() {
  if (configured !== undefined) return configured
  try {
    const env = getProfileAssistEnv()
    const ai = getAssistantAi()
    configured =
      env === null || ai === null
        ? null
        : createObjectivesAssist({
            model: { suggest: (request) => ai.run(suggestCareerObjectivesAction, request) },
            limiter: createObjectivesRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
            onFailure: logObjectivesAssistFailure,
          })
  } catch (error) {
    logObjectivesAssistFailure(error)
    configured = null
  }
  return configured
}

export function suggestCareerObjectives(userId: string, input: unknown): Promise<ObjectivesSuggestionResult> {
  const assist = getObjectivesAssist()
  if (assist === null) return Promise.resolve({ ok: false, error: "assist_not_configured" })
  return assist(userId, input)
}
