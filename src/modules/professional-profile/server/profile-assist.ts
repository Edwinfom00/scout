import "server-only"
import type { ProfileAssistEnv } from "@/lib/env"
import { getProfileAssistEnv } from "@/lib/server-env"
import type { EntryProposalResult, SkillSuggestionResult } from "@/modules/professional-profile/@types"
import {
  createAssistRequestLimiter,
  type AssistRequestLimiter,
} from "@/modules/professional-profile/server/assist-request-limiter"
import { createDeepSeekProfileModel } from "@/modules/professional-profile/server/deepseek-profile-model"
import {
  createEntryProposalService,
  type EntryProposalService,
} from "@/modules/professional-profile/server/entry-proposal"
import { logAssistFailure } from "@/modules/professional-profile/server/profile-events"

type ProfileAssist = {
  service: EntryProposalService
  entryLimiter: AssistRequestLimiter
  skillLimiter: AssistRequestLimiter
}

type AssistUnavailable = { ok: false; error: "assist_not_configured" | "rate_limited" }

let assist: ProfileAssist | null | undefined

function readEnv(): ProfileAssistEnv | null {
  try {
    return getProfileAssistEnv()
  } catch (error) {
    logAssistFailure(error)
    return null
  }
}

function getProfileAssist(): ProfileAssist | null {
  if (assist !== undefined) return assist
  const env = readEnv()
  assist = env && {
    service: createEntryProposalService({ model: createDeepSeekProfileModel(env), onFailure: logAssistFailure }),
    entryLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
    skillLimiter: createAssistRequestLimiter(env.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR),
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
