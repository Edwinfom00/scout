import { z } from "zod"
import { SEARCH_TERMS_LIMITS } from "@/modules/matching/constants/matching"

const term = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(2).max(SEARCH_TERMS_LIMITS.termLength))

export const searchTermsSchema = z.strictObject({
  terms: z
    .array(term)
    .max(SEARCH_TERMS_LIMITS.terms)
    .default([])
    .transform((terms) => [...new Set(terms)]),
})

export const runIdSchema = z.strictObject({ runId: z.uuid() })
