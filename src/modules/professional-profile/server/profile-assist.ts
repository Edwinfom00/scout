import "server-only"
import { getAssistantAi } from "@/lib/ai/assistant-ai-center"
import { getProfileAssistEnv } from "@/lib/server-env"
import type { EntryProposalResult, SkillSuggestionResult } from "@/modules/professional-profile/@types"
import {
  createAssistRequestLimiter,
  type AssistRequestLimiter,
} from "@/modules/professional-profile/server/assist-request-limiter"
import {
  createEntryProposalService,
  type EntryProposalService,
} from "@/modules/professional-profile/server/entry-proposal"
import { createProfileModel } from "@/modules/professional-profile/server/profile-ai-actions"
import { logAssistFailure } from "@/modules/professional-profile/server/profile-events"

type ProfileAssist = {
  service: EntryProposalService
  entryLimiter: AssistRequestLimiter
  skillLimiter: AssistRequestLimiter
}

type AssistUnavailable = { ok: false; error: "assist_not_configured" | "rate_limited" }

let assist: ProfileAssist | null | undefined

function createProfileAssist(): ProfileAssist | null {
  const env = getProfileAssistEnv()
  const ai = getAssistantAi()
  if (env === null || ai === null) return null
  return {
    service: createEntryProposalService({ model: createProfileModel(ai), onFailure: logAssistFailure }),
    entryLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
    skillLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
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
  return configured.service.proposeEntry(input)
}

export async function suggestProfileSkills(
  userId: string,
  input: unknown,
): Promise<SkillSuggestionResult | AssistUnavailable> {
  const configured = getProfileAssist()
  if (configured === null) return { ok: false, error: "assist_not_configured" }
  if (!configured.skillLimiter(userId)) return { ok: false, error: "rate_limited" }
  return configured.service.suggestSkills(input)
}
