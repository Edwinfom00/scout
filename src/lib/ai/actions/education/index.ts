import "server-only"
import type { z } from "zod"
import { buildEducationInstructions, buildEducationPrompt } from "@/lib/ai/actions/education/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type EducationActionOptions = {
  schema: z.ZodType
}

export function createEducationAction({ schema }: EducationActionOptions) {
  return defineAssistantAiAction<string>({
    name: "education",
    schema,
    instructions: buildEducationInstructions(),
    prompt: buildEducationPrompt,
  })
}
