import "server-only"
import { getDb } from "@/db"
import { getAssistantAi } from "@/lib/ai/assistant-ai-center"
import { getProfileAssistEnv, getResumeEnv } from "@/lib/server-env"
import { getDurableDispatcher, getRunAccessIssuer } from "@/lib/trigger/dispatcher"
import { getFileStorage } from "@/lib/uploadthing/storage"
import { getPrivateInferenceDecisionForUser } from "@/modules/consent/server/inference-queries"
import {
  getConfirmedProfileForUser,
  getProfileVersionForUser,
} from "@/modules/professional-profile/server/profile-reads"
import type { ResumeProfileSnapshot, ResumeStage, ResumeSubject } from "@/modules/resume/@types"
import { RESUME_ASSIST_INFERENCE } from "@/modules/resume/constants/resume"
import { createResumeWordingModel } from "@/modules/resume/server/resume-ai-actions"
import { logResumeEvent, logResumeSetupFailure } from "@/modules/resume/server/resume-events"
import { createDrizzleResumeRepository } from "@/modules/resume/server/resume-repository"
import {
  createResumeService,
  type ResumeProfileSource,
  type ResumeService,
  type ResumeWording,
} from "@/modules/resume/server/resume-service"

let service: ResumeService | undefined

function toSnapshot(
  record: { id: string; version: number; contentHash: string; facts: ResumeProfileSnapshot["facts"] } | null,
): ResumeProfileSnapshot | null {
  if (record === null) return null
  return { id: record.id, version: record.version, contentHash: record.contentHash, facts: record.facts }
}

const profileSource: ResumeProfileSource = {
  current: async (userId) => toSnapshot(await getConfirmedProfileForUser(userId)),
  version: async (userId, profileVersionId) => toSnapshot(await getProfileVersionForUser(userId, profileVersionId)),
}

function createWording(): ResumeWording | null {
  try {
    const assistEnv = getProfileAssistEnv()
    const ai = getAssistantAi()
    if (assistEnv === null || ai === null) return null
    return {
      model: createResumeWordingModel(ai, getResumeEnv().RESUME_ASSIST_MAX_OUTPUT_TOKENS),
      modelKey: assistEnv.PROFILE_ASSIST_MODEL,
    }
  } catch (error) {
    logResumeSetupFailure(error)
    return null
  }
}

function createService(): ResumeService {
  return createResumeService({
    repository: createDrizzleResumeRepository(getDb()),
    profiles: profileSource,
    inference: {
      allowed: async (userId) => (await getPrivateInferenceDecisionForUser(userId, RESUME_ASSIST_INFERENCE)).allowed,
    },
    wording: createWording(),
    dispatcher: getDurableDispatcher(),
    storage: getFileStorage(),
    runAccess: getRunAccessIssuer(),
    downloadUrlSeconds: getResumeEnv().RESUME_DOWNLOAD_URL_SECONDS ?? null,
    onEvent: logResumeEvent,
  })
}

export function getResumeService(): ResumeService {
  service ??= createService()
  return service
}

export function isResumeAssistConfigured() {
  try {
    return getProfileAssistEnv() !== null && getAssistantAi() !== null
  } catch {
    return false
  }
}

export function requestMasterResumeGeneration(subject: ResumeSubject, input: unknown) {
  return getResumeService().requestGeneration(subject, input)
}

export function editMasterResume(subject: ResumeSubject, input: unknown) {
  return getResumeService().editVersion(subject, input)
}

export function approveMasterResume(subject: ResumeSubject, input: unknown) {
  return getResumeService().approve(subject, input)
}

export function retryMasterResumeRender(subject: ResumeSubject, input: unknown) {
  return getResumeService().retryRender(subject, input)
}

export function runResumeGeneration(generationId: string, report?: (stage: ResumeStage) => void) {
  return getResumeService().runGeneration(generationId, report)
}

export function runResumeRender(renderId: string, report?: (stage: ResumeStage) => void) {
  return getResumeService().runRender(renderId, report)
}

export function failResumeGeneration(generationId: string) {
  return getResumeService().failGeneration(generationId, "interrupted")
}

export function failResumeRender(renderId: string) {
  return getResumeService().failRender(renderId, "interrupted")
}
