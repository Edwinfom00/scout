import "server-only"
import type { z } from "zod"
import { buildProfileAboutInstructions, buildProfileAboutPrompt } from "@/lib/ai/actions/profile-about/prompt"
import { defineAssistantAiAction } from "@/lib/ai/assistant-ai"

export type ProfileAboutActionOptions = {
  schema: z.ZodType
}

export function createProfileAboutAction({ schema }: ProfileAboutActionOptions) {
  return defineAssistantAiAction<string>({
    name: "profile_about",
    schema,
    instructions: buildProfileAboutInstructions,
    prompt: buildProfileAboutPrompt,
  })
}
