import "server-only"
import type { z } from "zod"
import {
  buildCareerObjectivesInstructions,
  buildCareerObjectivesPrompt,
  type CareerObjectivesLimits,
  type CareerObjectivesPromptInput,
} from "@/lib/ai/actions/career-objectives/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type CareerObjectivesActionOptions = {
  schema: z.ZodType
  seniorityLevels: readonly string[]
  limits: CareerObjectivesLimits
}

export function createCareerObjectivesAction({ schema, seniorityLevels, limits }: CareerObjectivesActionOptions) {
  return defineAssistantAiAction<CareerObjectivesPromptInput>({
    name: "career_objective_suggestions",
    schema,
    instructions: () => buildCareerObjectivesInstructions(seniorityLevels, limits),
    prompt: buildCareerObjectivesPrompt,
  })
}
