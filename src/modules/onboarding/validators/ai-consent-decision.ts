import { z } from "zod"
import { AI_PROCESSING_DECISIONS } from "@/modules/consent/constants/consent"
import { ONBOARDING_VALIDATION_MESSAGES } from "@/modules/onboarding/constants/messages"

export const aiConsentDecisionSchema = z
  .object({
    version: z.string().trim().min(1).max(32),
    contentHash: z.string().regex(/^[a-f0-9]{64}$/),
    decision: z.enum(AI_PROCESSING_DECISIONS, {
      message: ONBOARDING_VALIDATION_MESSAGES.decisionRequired,
    }),
  })
  .strict()

export type AiConsentDecisionValues = z.infer<typeof aiConsentDecisionSchema>
