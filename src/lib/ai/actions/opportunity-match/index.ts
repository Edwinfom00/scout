import "server-only"
import type { z } from "zod"
import {
  buildOpportunityMatchInstructions,
  buildOpportunityMatchPrompt,
  type OpportunityMatchLimits,
  type OpportunityMatchPromptInput,
} from "@/lib/ai/actions/opportunity-match/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type { OpportunityMatchPromptInput }

export function createOpportunityMatchAction(schema: z.ZodType, limits: OpportunityMatchLimits & { maxOutputTokens: number }) {
  return defineAssistantAiAction<OpportunityMatchPromptInput>({
    name: "opportunity_match_analysis",
    schema,
    instructions: () => buildOpportunityMatchInstructions(limits),
    prompt: buildOpportunityMatchPrompt,
    maxOutputTokens: limits.maxOutputTokens,
  })
}
