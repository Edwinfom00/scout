import "server-only"
import type { z } from "zod"
import {
  buildResumeWordingInstructions,
  buildResumeWordingPrompt,
  type ResumeWordingLimits,
  type ResumeWordingPromptInput,
} from "@/lib/ai/actions/resume-wording/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type ResumeWordingActionOptions = {
  schema: z.ZodType
  limits: ResumeWordingLimits
  maxOutputTokens?: number
}

const RESUME_WORDING_TIMEOUT_MS = 90_000

export function createResumeWordingAction({ schema, limits, maxOutputTokens }: ResumeWordingActionOptions) {
  return defineAssistantAiAction<ResumeWordingPromptInput>({
    name: "resume_wording",
    schema,
    instructions: () => buildResumeWordingInstructions(limits),
    prompt: buildResumeWordingPrompt,
    timeoutMs: RESUME_WORDING_TIMEOUT_MS,
    maxOutputTokens,
  })
}
