import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export const CV_IMPORT_PROMPT_SECTIONS = [
  "profile",
  "experiences",
  "education",
  "skills",
  "projects",
  "languages",
  "certifications",
] as const

export type CvImportPromptSection = (typeof CV_IMPORT_PROMPT_SECTIONS)[number]

export type CvImportPromptValues = {
  employmentTypes: readonly string[]
  languageLevels: readonly string[]
}

export function buildCvImportInstructions(section: CvImportPromptSection, values: CvImportPromptValues) {
  return [
    loadActionPrompt("cv-import"),
    loadActionPrompt(`cv-import/${section}`, {
      employmentTypes: values.employmentTypes.join(", "),
      languageLevels: values.languageLevels.join(", "),
    }),
  ].join("\n\n")
}

export function buildCvImportPrompt(text: string) {
  return wrapUntrusted("cv", text)
}
