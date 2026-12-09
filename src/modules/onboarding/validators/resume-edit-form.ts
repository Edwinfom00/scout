import { z } from "zod"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { RESUME_TEMPLATE_KEYS } from "@/modules/resume/constants/templates"

export const RESUME_EDIT_MESSAGES = {
  required: "required",
  tooLong: "too_long",
  tooManyBullets: "too_many_bullets",
} as const

const optionalText = (max: number) => z.string().trim().max(max, RESUME_EDIT_MESSAGES.tooLong)

const toggledText = z
  .object({ included: z.boolean(), text: optionalText(RESUME_LIMITS.text) })
  .refine((value) => !value.included || value.text !== "", {
    message: RESUME_EDIT_MESSAGES.required,
    path: ["text"],
  })

const listItem = z.object({ ref: z.string().min(1), included: z.boolean() })

export const resumeEditFormSchema = z.object({
  templateKey: z.enum(RESUME_TEMPLATE_KEYS),
  headline: toggledText,
  summary: toggledText,
  experiences: z.array(
    listItem.extend({
      description: optionalText(RESUME_LIMITS.description),
      bullets: z
        .array(z.object({ text: optionalText(RESUME_LIMITS.bullet) }))
        .max(RESUME_LIMITS.bullets, RESUME_EDIT_MESSAGES.tooManyBullets),
    }),
  ),
  projects: z.array(listItem.extend({ description: optionalText(RESUME_LIMITS.description) })),
  education: z.array(listItem),
  certifications: z.array(listItem),
  skills: z.array(listItem),
  languages: z.array(listItem),
  links: z.array(listItem),
})

export type ResumeEditFormValues = z.infer<typeof resumeEditFormSchema>
