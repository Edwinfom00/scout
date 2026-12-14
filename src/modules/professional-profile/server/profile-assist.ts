import "server-only"
import { getAssistantAi } from "@/lib/ai/assistant-ai-center"
import { getProfileAssistEnv } from "@/lib/server-env"
import type { EntryProposalResult, SkillSuggestionResult } from "@/modules/professional-profile/@types"
import {
  assistCacheKey,
  createAssistResultCache,
  type AssistResultCache,
} from "@/modules/professional-profile/server/assist-result-cache"
import {
  createAssistRequestLimiter,
  type AssistRequestLimiter,
} from "@/modules/professional-profile/server/assist-request-limiter"
import {
  createEntryProposalService,
  type EntryProposalService,
} from "@/modules/professional-profile/server/entry-proposal"
import { createProfileModel, createSectionModel } from "@/modules/professional-profile/server/profile-ai-actions"
import { logAssistFailure } from "@/modules/professional-profile/server/profile-events"
import {
  createSectionProposalService,
  isSectionEntryKind,
  type SectionProposalService,
} from "@/modules/professional-profile/server/section-proposal"
import { skillSuggestionRequestSchema } from "@/modules/professional-profile/validators/entry-proposal"

const SKILL_CACHE_TTL_MS = 10 * 60 * 1000
const SKILL_CACHE_MAX_ENTRIES = 500

type ProfileAssist = {
  service: EntryProposalService
  sectionService: SectionProposalService
  entryLimiter: AssistRequestLimiter
  skillProfileLimiter: AssistRequestLimiter
  skillSearchLimiter: AssistRequestLimiter
  skillCache: AssistResultCache<SkillSuggestionOutcome>
}

type AssistUnavailable = { ok: false; error: "assist_not_configured" | "rate_limited" }

type SkillSuggestionOutcome = SkillSuggestionResult | AssistUnavailable

let assist: ProfileAssist | null | undefined

function createProfileAssist(): ProfileAssist | null {
  const env = getProfileAssistEnv()
  const ai = getAssistantAi()
  if (env === null || ai === null) return null
  return {
    service: createEntryProposalService({ model: createProfileModel(ai), onFailure: logAssistFailure }),
    sectionService: createSectionProposalService({ model: createSectionModel(ai), onFailure: logAssistFailure }),
    entryLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
    skillProfileLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
    skillSearchLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
    skillCache: createAssistResultCache<SkillSuggestionOutcome>({
      ttlMs: SKILL_CACHE_TTL_MS,
      maxEntries: SKILL_CACHE_MAX_ENTRIES,
    }),
  }
}

function getProfileAssist(): ProfileAssist | null {
  if (assist !== undefined) return assist
  try {
    assist = createProfileAssist()
  } catch (error) {
    logAssistFailure(error)
    assist = null
  }
  return assist
}

function isSectionRequest(input: unknown) {
  if (typeof input !== "object" || input === null || !("kind" in input)) return false
  return typeof input.kind === "string" && isSectionEntryKind(input.kind)
}

export function isProfileAssistConfigured(): boolean {
  return getProfileAssist() !== null
}

export async function proposeProfileEntryFromDescription(
  userId: string,
  input: unknown,
): Promise<EntryProposalResult | AssistUnavailable> {
  const configured = getProfileAssist()
  if (configured === null) return { ok: false, error: "assist_not_configured" }
  if (!configured.entryLimiter(userId)) return { ok: false, error: "rate_limited" }
  return isSectionRequest(input) ? configured.sectionService.proposeSection(input) : configured.service.proposeEntry(input)
}

export async function suggestProfileSkills(
  userId: string,
  input: unknown,
): Promise<SkillSuggestionOutcome> {
  const configured = getProfileAssist()
  if (configured === null) return { ok: false, error: "assist_not_configured" }
  const request = skillSuggestionRequestSchema.safeParse(input)
  if (!request.success) return { ok: false, error: "invalid_input" }

  const key = assistCacheKey(userId, request.data)
  const cached = configured.skillCache.get(key)
  if (cached !== undefined) return cached

  const limiter = request.data.query === "" ? configured.skillProfileLimiter : configured.skillSearchLimiter
  return configured.skillCache.share(key, async () => {
    if (!limiter(userId)) return { ok: false, error: "rate_limited" }
    const result = await configured.service.suggestSkills(request.data)
    if (result.ok || result.error === "nothing_found") configured.skillCache.set(key, result)
    return result
  })
}
