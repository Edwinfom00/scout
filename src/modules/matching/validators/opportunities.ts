import { z } from "zod"
import {
  FEEDBACK_KINDS,
  MATCH_OUTCOMES,
  OPPORTUNITY_LIST_LIMITS,
  OPPORTUNITY_USER_STATES,
} from "@/modules/matching/constants/matching"
import { OPPORTUNITY_WORKPLACE_MODES } from "@/modules/opportunity-index/constants/opportunity"

export const opportunityFilterSchema = z.strictObject({
  outcomes: z.array(z.enum(MATCH_OUTCOMES)).max(MATCH_OUTCOMES.length).default(["eligible", "review"]),
  states: z.array(z.enum(OPPORTUNITY_USER_STATES)).max(OPPORTUNITY_USER_STATES.length).default([]),
  minimumScore: z.number().int().min(0).max(100).default(0),
  workplaceModes: z.array(z.enum(OPPORTUNITY_WORKPLACE_MODES)).max(OPPORTUNITY_WORKPLACE_MODES.length).default([]),
  countryCodes: z.array(z.string().regex(/^[A-Z]{2}$/)).max(30).default([]),
  query: z
    .string()
    .trim()
    .max(120)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .default(null),
  onlyNew: z.boolean().default(false),
  sort: z.enum(["score", "recent"]).default("score"),
  cursor: z.string().max(200).nullable().default(null),
  limit: z.number().int().min(1).max(OPPORTUNITY_LIST_LIMITS.maxPageSize).default(OPPORTUNITY_LIST_LIMITS.pageSize),
})

export const opportunityIdSchema = z.strictObject({ opportunityId: z.uuid() })

export const feedbackInputSchema = z.strictObject({
  opportunityId: z.uuid(),
  kind: z.enum(FEEDBACK_KINDS),
})

export const retractFeedbackSchema = z.strictObject({ feedbackId: z.uuid() })

export const presentedSchema = z.strictObject({ opportunityIds: z.array(z.uuid()).min(1).max(OPPORTUNITY_LIST_LIMITS.maxPageSize) })

export const historySchema = z.strictObject({ limit: z.number().int().min(1).max(50).default(20) })
