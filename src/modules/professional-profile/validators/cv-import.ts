import { z } from "zod"
import { LANGUAGE_LEVELS } from "@/modules/professional-profile/constants/profile"
import { modelEducationSchema, modelExperienceSchema } from "@/modules/professional-profile/validators/entry-proposal"

const statedText = (description: string) => z.string().nullable().describe(description)

const statedMonth = (description: string) =>
  z.string().nullable().describe(`${description}: YYYY-MM, only when both month and year are written, otherwise null`)

const linkReference = (description: string) =>
  z.string().nullable().describe(`${description}: the [link-N] placeholder exactly as written in the CV, otherwise null`)

export const cvProfileModelSchema = z.object({
  headline: statedText("The professional title or tagline under the name, exactly as written, or null"),
  summary: statedText("The profile, summary, or about paragraph, in its own words and language, or null"),
})

export const cvExperiencesModelSchema = z.object({
  experiences: z.array(modelExperienceSchema).describe("Every job, most recent first"),
})

export const cvEducationModelSchema = z.object({
  education: z.array(modelEducationSchema).describe("Every degree, diploma, or school, most recent first"),
})

export const cvSkillsModelSchema = z.object({
  skills: z.array(z.string()).describe("Every skill, tool, technology, or method written in the CV, as written"),
})

export const cvProjectsModelSchema = z.object({
  projects: z
    .array(
      z.object({
        name: statedText("The project name exactly as written, or null"),
        role: statedText("The job seeker's role in the project exactly as written, or null"),
        url: linkReference("The project link"),
        startMonth: statedMonth("Start"),
        endMonth: statedMonth("End"),
        summary: statedText("What the project is and what the job seeker did, in the CV's words, or null"),
        skills: z.array(z.string()).describe("Technologies or skills written for this project"),
      }),
    )
    .describe("Every personal, academic, open-source, or professional project listed apart from jobs"),
})

export const cvLanguagesModelSchema = z.object({
  languages: z
    .array(
      z.object({
        name: z.string().describe("The language name exactly as written in the CV"),
        level: z.enum(LANGUAGE_LEVELS).nullable().describe("Only when a level is written next to the language"),
      }),
    )
    .describe("Every spoken or written human language listed"),
})

export const cvCertificationsModelSchema = z.object({
  certifications: z
    .array(
      z.object({
        name: statedText("The certification or license name exactly as written, or null"),
        issuer: statedText("The issuing organization exactly as written, or null"),
        issueMonth: statedMonth("Issued"),
        expiryMonth: statedMonth("Expires"),
        credentialUrl: linkReference("The credential link"),
      }),
    )
    .describe("Every certification, license, or accreditation"),
})

export const CV_MODEL_SCHEMAS = {
  profile: cvProfileModelSchema,
  experiences: cvExperiencesModelSchema,
  education: cvEducationModelSchema,
  skills: cvSkillsModelSchema,
  projects: cvProjectsModelSchema,
  languages: cvLanguagesModelSchema,
  certifications: cvCertificationsModelSchema,
} as const

export type CvModelSection = keyof typeof CV_MODEL_SCHEMAS

export type CvModelOutput<Section extends CvModelSection> = z.infer<(typeof CV_MODEL_SCHEMAS)[Section]>
