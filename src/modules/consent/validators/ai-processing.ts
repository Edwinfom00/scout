import { z } from "zod"
import {
  AI_PROCESSING_DECISIONS,
  CONTENT_HASH_PATTERN,
  LEGAL_DOCUMENT_LIMITS,
} from "@/modules/consent/constants/consent"

export const recordAiProcessingDecisionSchema = z
  .object({
    noticeVersion: z.string().trim().min(1).max(LEGAL_DOCUMENT_LIMITS.maxVersionLength),
    noticeContentHash: z.string().regex(CONTENT_HASH_PATTERN),
    decision: z.enum(AI_PROCESSING_DECISIONS),
  })
  .strict()

export type RecordAiProcessingDecisionInput = z.input<typeof recordAiProcessingDecisionSchema>
