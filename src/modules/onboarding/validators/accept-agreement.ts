import { z } from "zod"

export const acceptAgreementSchema = z
  .object({
    version: z.string().trim().min(1).max(32),
    contentHash: z.string().regex(/^[a-f0-9]{64}$/),
    acknowledgedSectionIds: z.array(z.string().trim().min(1).max(64)).min(1).max(64),
    affirmed: z.literal(true),
  })
  .strict()

export type AcceptAgreementValues = z.infer<typeof acceptAgreementSchema>
