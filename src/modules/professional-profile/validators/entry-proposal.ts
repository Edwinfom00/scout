import { z } from "zod"
import {
  EMPLOYMENT_TYPES,
  ENTRY_PROPOSAL_LIMITS,
  PROFILE_ENTRY_KINDS,
  PROFILE_LIMITS,
  SKILL_BASES,
  SKILL_KINDS,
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

const excerpt = (max: number) =>
  z.string().transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, max))

const contextRoleSchema = z
  .object({
    title: contextText(PROFILE_LIMITS.title),
    summary: excerpt(SKILL_SUGGESTION_LIMITS.contextSummary).default(""),
  })
  .strict()

const contextEducationSchema = z
  .object({
    qualification: contextText(PROFILE_LIMITS.qualification),
    fieldOfStudy: contextText(PROFILE_LIMITS.fieldOfStudy).default(""),
  })
  .strict()

export const skillSuggestionRequestSchema = z
  .object({
    query: contextText(SKILL_SUGGESTION_LIMITS.queryMax),
    headline: contextText(PROFILE_LIMITS.headline).default(""),
    roles: z.array(contextRoleSchema).max(SKILL_SUGGESTION_LIMITS.contextRoles),
    education: z.array(contextEducationSchema).max(SKILL_SUGGESTION_LIMITS.contextEducation).default([]),
    exclude: z.array(contextText(PROFILE_LIMITS.skill)).max(PROFILE_LIMITS.skills),
  })
  .strict()
  .transform((request) => ({
    ...request,
    roles: request.roles.filter((role) => role.title !== "" || role.summary !== ""),
    education: request.education.filter((entry) => entry.qualification !== "" || entry.fieldOfStudy !== ""),
  }))
  .refine(
    (request) =>
      request.query !== "" || request.headline !== "" || request.roles.length > 0 || request.education.length > 0,
  )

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

export const modelAboutSchema = z.object({
  headline: z
    .string()
    .nullable()
    .describe("A short professional title built only from words in the description, or null"),
  summary: z
    .string()
    .nullable()
    .describe("A first-person About paragraph using only facts stated in the description, in its language, or null"),
})

export type ModelAbout = z.infer<typeof modelAboutSchema>

export const modelSkillsSchema = z.object({
  skills: z
    .array(
      z.object({
        name: z.string().describe("A short, standard skill name"),
        kind: z.enum(SKILL_KINDS).describe("hard for a tool, method, technology, or domain skill; soft for a behavior"),
        basis: z
          .enum(SKILL_BASES)
          .describe("stated when the profile names or clearly describes the skill, otherwise related"),
        reason: z.string().nullable().describe("One short sentence on why it fits this profile, or null"),
      }),
    )
    .describe("Skill suggestions, most useful first"),
})

export type ModelSkill = z.infer<typeof modelSkillsSchema>["skills"][number]
