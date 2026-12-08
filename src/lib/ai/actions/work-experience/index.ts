import "server-only"
import type { z } from "zod"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"
import {
  buildWorkExperienceInstructions,
  buildWorkExperiencePrompt,
} from "@/lib/ai/actions/work-experience/prompt"

export type WorkExperienceActionOptions = {
  schema: z.ZodType
  employmentTypes: readonly string[]
}

export function createWorkExperienceAction({ schema, employmentTypes }: WorkExperienceActionOptions) {
  return defineAssistantAiAction<string>({
    name: "work_experience",
    schema,
    instructions: () => buildWorkExperienceInstructions(employmentTypes),
    prompt: buildWorkExperiencePrompt,
  })
}
