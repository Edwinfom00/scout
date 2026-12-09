import { z } from "zod"
import { RESUME_ASSISTANCE_MODES, RESUME_LANGUAGES, RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { DEFAULT_RESUME_TEMPLATE_KEY, RESUME_TEMPLATE_KEYS } from "@/modules/resume/constants/templates"

const uuid = z.uuid()

const sha256 = z.string().regex(/^[0-9a-f]{64}$/u)

const ref = z.string().trim().min(1).max(400)

const editedText = z.string().trim().min(1).max(RESUME_LIMITS.text)

export const generationRequestSchema = z.strictObject({
  templateKey: z.enum(RESUME_TEMPLATE_KEYS).default(DEFAULT_RESUME_TEMPLATE_KEY),
  language: z.enum(RESUME_LANGUAGES),
  assistance: z.enum(RESUME_ASSISTANCE_MODES),
})

export const resumeEditSchema = z.strictObject({
  baseVersionId: uuid,
  baseContentHash: sha256,
  templateKey: z.enum(RESUME_TEMPLATE_KEYS).optional(),
  headline: editedText.nullable(),
  summary: editedText.nullable(),
  experiences: z
    .array(
      z.strictObject({
        ref,
        description: z.string().trim().min(1).max(RESUME_LIMITS.description).nullable(),
        bullets: z.array(z.string().trim().min(1).max(RESUME_LIMITS.bullet)).max(RESUME_LIMITS.bullets),
      }),
    )
    .max(50),
  projects: z
    .array(
      z.strictObject({
        ref,
        description: z.string().trim().min(1).max(RESUME_LIMITS.description).nullable(),
      }),
    )
    .max(50),
  education: z.array(ref).max(50),
  certifications: z.array(ref).max(50),
  skills: z.array(ref).max(100),
  languages: z.array(ref).max(50),
  links: z.array(ref).max(20),
})

export const resumeApprovalSchema = z.strictObject({
  resumeVersionId: uuid,
  contentHash: sha256,
  fileHash: sha256,
})

export const templatePreviewSchema = z.strictObject({
  templateKey: z.enum(RESUME_TEMPLATE_KEYS),
  language: z.enum(RESUME_LANGUAGES),
})

export const resumeVersionSelectorSchema = z.strictObject({
  resumeVersionId: uuid,
})

export const resumeGenerationSelectorSchema = z.strictObject({
  generationId: uuid,
})

const modelText = z.string().max(RESUME_LIMITS.text * 2).nullable()

export const resumeWordingOutputSchema = z.object({
  headline: modelText,
  summary: modelText,
  experiences: z
    .array(
      z.object({
        ref: z.string(),
        description: modelText,
        bullets: z.array(z.string().max(RESUME_LIMITS.bullet * 2)).max(RESUME_LIMITS.bullets * 2),
      }),
    )
    .max(60),
  projects: z
    .array(
      z.object({
        ref: z.string(),
        description: modelText,
      }),
    )
    .max(60),
})

export type ResumeEditInput = z.infer<typeof resumeEditSchema>

export type ResumeWordingOutput = z.infer<typeof resumeWordingOutputSchema>
