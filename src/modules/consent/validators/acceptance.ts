import { z } from "zod"
import {
  CONTENT_HASH_PATTERN,
  LEGAL_DOCUMENT_KINDS,
  LEGAL_DOCUMENT_LIMITS,
} from "@/modules/consent/constants/consent"

export const acceptLegalDocumentSchema = z
  .object({
    documentKind: z.enum(LEGAL_DOCUMENT_KINDS),
    version: z.string().trim().min(1).max(LEGAL_DOCUMENT_LIMITS.maxVersionLength),
    contentHash: z.string().regex(CONTENT_HASH_PATTERN),
    acknowledgedSectionIds: z
      .array(z.string().trim().min(1).max(LEGAL_DOCUMENT_LIMITS.maxSectionIdLength))
      .max(LEGAL_DOCUMENT_LIMITS.maxAcknowledgedSections)
      .transform((ids) => [...new Set(ids)]),
    affirmed: z.literal(true),
  })
  .strict()

export const revokeLegalAcceptanceSchema = z
  .object({
    documentKind: z.enum(LEGAL_DOCUMENT_KINDS),
  })
  .strict()

export type AcceptLegalDocumentInput = z.input<typeof acceptLegalDocumentSchema>

export type RevokeLegalAcceptanceInput = z.input<typeof revokeLegalAcceptanceSchema>
