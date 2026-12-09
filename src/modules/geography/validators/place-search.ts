import { z } from "zod"
import {
  PLACE_DIRECTORY_SEARCH_LIMITS,
  PLACE_LOCALES,
  SEARCHABLE_PLACE_KINDS,
} from "@/modules/geography/constants/target"

export const placeDirectorySearchSchema = z
  .object({
    query: z
      .string()
      .transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim())
      .pipe(z.string().min(PLACE_DIRECTORY_SEARCH_LIMITS.queryMin).max(PLACE_DIRECTORY_SEARCH_LIMITS.queryMax)),
    kinds: z
      .array(z.enum(SEARCHABLE_PLACE_KINDS))
      .min(1)
      .max(SEARCHABLE_PLACE_KINDS.length)
      .transform((kinds) => [...new Set(kinds)])
      .optional()
      .transform((kinds) => kinds ?? [...SEARCHABLE_PLACE_KINDS]),
    countryCode: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .nullish()
      .transform((value) => value ?? null),
    locale: z
      .enum(PLACE_LOCALES)
      .optional()
      .transform((value) => value ?? "en"),
  })
  .strict()
