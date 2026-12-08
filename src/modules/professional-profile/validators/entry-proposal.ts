import { z } from "zod"
import {
  EMPLOYMENT_TYPES,
  ENTRY_PROPOSAL_LIMITS,
  PROFILE_ENTRY_KINDS,
  PROFILE_LIMITS,
  SKILL_SUGGESTION_LIMITS,
} from "@/modules/professional-profile/constants/profile"

export const entryProposalRequestSchema = z
  .object({
    kind: z.enum(PROFILE_ENTRY_KINDS),
    description: z
      .string()
      .transform((value) => value.normalize("NFC").trim())
      .pipe(z.string().min(ENTRY_PROPOSAL_LIMITS.descriptionMin).max(ENTRY_PROPOSAL_LIMITS.descriptionMax)),
  })
  .strict()

export type EntryProposalRequestInput = z.input<typeof entryProposalRequestSchema>

const contextText = (max: number) =>
  z
    .string()
    .transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max))

export const skillSuggestionRequestSchema = z
  .object({
    query: contextText(SKILL_SUGGESTION_LIMITS.queryMax),
    roles: z.array(contextText(PROFILE_LIMITS.title)).max(SKILL_SUGGESTION_LIMITS.contextRoles),
    exclude: z.array(contextText(PROFILE_LIMITS.skill)).max(PROFILE_LIMITS.skills),
  })
  .strict()
  .refine((request) => request.query !== "" || request.roles.some((role) => role !== ""))

export type SkillSuggestionRequestInput = z.input<typeof skillSuggestionRequestSchema>

export const modelExperienceSchema = z.object({
  title: z.string().nullable().describe("The job title exactly as stated, or null"),
  organization: z.string().nullable().describe("The employer or organization exactly as stated, or null"),
  location: z.string().nullable().describe("The work location exactly as stated, or null"),
  employmentType: z
    .enum(EMPLOYMENT_TYPES)
    .nullable()
    .describe("Only when the text states the contract type, otherwise null"),
  startMonth: z.string().nullable().describe("YYYY-MM, only when both month and year are stated, otherwise null"),
  endMonth: z.string().nullable().describe("YYYY-MM, only when both month and year are stated, otherwise null"),
  current: z.boolean().nullable().describe("true only when the text says the role is ongoing"),
  summary: z
    .string()
    .nullable()
    .describe("A concise summary of responsibilities and results stated in the text, in its language, or null"),
})

export type ModelExperience = z.infer<typeof modelExperienceSchema>

export const modelEducationSchema = z.object({
  qualification: z.string().nullable().describe("The degree, diploma, or certificate exactly as stated, or null"),
  institution: z.string().nullable().describe("The school or institution exactly as stated, or null"),
  fieldOfStudy: z.string().nullable().describe("The field or major exactly as stated, or null"),
  startYear: z.number().int().nullable().describe("The four-digit start year when stated, otherwise null"),
  endYear: z.number().int().nullable().describe("The four-digit end or graduation year when stated, otherwise null"),
})

export type ModelEducation = z.infer<typeof modelEducationSchema>

export const modelSkillsSchema = z.object({
  skills: z.array(z.string()).describe("Short skill names, most relevant first"),
})
