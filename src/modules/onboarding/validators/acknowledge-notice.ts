import { z } from "zod"
import { ONBOARDING_VALIDATION_MESSAGES } from "@/modules/onboarding/constants/messages"

export const acknowledgeNoticeSchema = z
  .object({
    version: z.string().trim().min(1).max(32),
    contentHash: z.string().regex(/^[a-f0-9]{64}$/),
    affirmed: z.boolean().refine((value) => value, {
      message: ONBOARDING_VALIDATION_MESSAGES.acknowledgementRequired,
    }),
  })
  .strict()

export type AcknowledgeNoticeValues = z.infer<typeof acknowledgeNoticeSchema>
