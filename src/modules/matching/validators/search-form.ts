import { z } from "zod"
import { EXTRA_TERMS_SEPARATOR, SEARCH_FORM_MESSAGES } from "@/modules/matching/constants/feed"
import { SEARCH_TERMS_LIMITS } from "@/modules/matching/constants/matching"
import { splitExtraTerms } from "@/modules/matching/hooks/search-run-status"

const TERM_MINIMUM_LENGTH = 2

export const searchFormSchema = z.object({
  terms: z
    .string()
    .transform((value) => splitExtraTerms(value, EXTRA_TERMS_SEPARATOR))
    .refine((terms) => terms.length <= SEARCH_TERMS_LIMITS.terms, { message: SEARCH_FORM_MESSAGES.tooManyTerms })
    .refine(
      (terms) => terms.every((term) => term.length >= TERM_MINIMUM_LENGTH && term.length <= SEARCH_TERMS_LIMITS.termLength),
      { message: SEARCH_FORM_MESSAGES.termLength },
    ),
})

export type SearchFormInput = z.input<typeof searchFormSchema>

export type SearchFormValues = z.output<typeof searchFormSchema>
