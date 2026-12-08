import "server-only"
import { after } from "next/server"
import { getDb } from "@/db"
import { getAssistantAi } from "@/lib/ai/assistant-ai-center"
import { getProfileAssistEnv } from "@/lib/server-env"
import type { CvImportStartResult } from "@/modules/professional-profile/@types"
import { createDrizzleCvImportRepository } from "@/modules/professional-profile/server/cv-import-repository"
import {
  createCvImportService,
  type CvImportReadResult,
  type CvImportService,
  type CvUpload,
} from "@/modules/professional-profile/server/cv-import-service"
import { readCvPdf } from "@/modules/professional-profile/server/cv-pdf"
import { createAssistRequestLimiter } from "@/modules/professional-profile/server/assist-request-limiter"
import { createCvModel } from "@/modules/professional-profile/server/profile-ai-actions"
import { logAssistFailure, logCvImportEvent } from "@/modules/professional-profile/server/profile-events"

let service: CvImportService | undefined

function createService(): CvImportService {
  let env: ReturnType<typeof getProfileAssistEnv> = null
  let ai: ReturnType<typeof getAssistantAi> = null
  try {
    env = getProfileAssistEnv()
    ai = getAssistantAi()
  } catch (error) {
    logAssistFailure(error)
  }
  const limit = env?.PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR ?? 0
  return createCvImportService({
    repository: createDrizzleCvImportRepository(getDb()),
    readPdf: readCvPdf,
    model: env !== null && ai !== null ? createCvModel(ai, env.PROFILE_CV_IMPORT_MAX_OUTPUT_TOKENS) : null,
    limiter: createAssistRequestLimiter(limit),
    schedule: (task) => after(task),
    onEvent: logCvImportEvent,
  })
}

function getCvImportService(): CvImportService {
  service ??= createService()
  return service
}

export function startProfileCvImport(userId: string, upload: CvUpload): Promise<CvImportStartResult> {
  return getCvImportService().start(userId, upload)
}

export function getProfileCvImport(userId: string): Promise<CvImportReadResult> {
  return getCvImportService().get(userId)
}

export function dismissProfileCvImport(userId: string) {
  return getCvImportService().dismiss(userId)
}
