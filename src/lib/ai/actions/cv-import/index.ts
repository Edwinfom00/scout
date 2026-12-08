import "server-only"
import type { z } from "zod"
import {
  buildCvImportInstructions,
  buildCvImportPrompt,
  type CvImportPromptSection,
  type CvImportPromptValues,
} from "@/lib/ai/actions/cv-import/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

const CV_IMPORT_TIMEOUT_MS = 90_000

export type CvImportActionOptions = CvImportPromptValues & {
  section: CvImportPromptSection
  schema: z.ZodType
  maxOutputTokens?: number
}

export function createCvImportAction({ section, schema, maxOutputTokens, ...values }: CvImportActionOptions) {
  return defineAssistantAiAction<string>({
    name: `cv_${section}`,
    schema,
    instructions: () => buildCvImportInstructions(section, values),
    prompt: buildCvImportPrompt,
    timeoutMs: CV_IMPORT_TIMEOUT_MS,
    maxOutputTokens,
  })
}
