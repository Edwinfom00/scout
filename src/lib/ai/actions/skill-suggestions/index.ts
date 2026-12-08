import "server-only"
import type { z } from "zod"
import {
  buildSkillSuggestionInstructions,
  buildSkillSuggestionPrompt,
  type SkillSuggestionLimits,
  type SkillSuggestionPromptInput,
} from "@/lib/ai/actions/skill-suggestions/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type SkillSuggestionsActionOptions = {
  schema: z.ZodType
  limits: SkillSuggestionLimits
}

export function createSkillSuggestionsAction({ schema, limits }: SkillSuggestionsActionOptions) {
  return defineAssistantAiAction<SkillSuggestionPromptInput>({
    name: "skill_suggestions",
    schema,
    instructions: () => buildSkillSuggestionInstructions(limits),
    prompt: buildSkillSuggestionPrompt,
  })
}
