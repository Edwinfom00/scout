import "server-only"
import { createDeepSeek } from "@ai-sdk/deepseek"
import type { LanguageModel } from "ai"
import { createAssistantAi, type AssistantAi, type AssistantAiCallSink } from "@/lib/ai/assistant-ai"
import { getProfileAssistEnv } from "@/lib/server-env"

let center: AssistantAi | null | undefined

let languageModel: LanguageModel | null | undefined

export function getAssistantLanguageModel(): LanguageModel | null {
  if (languageModel !== undefined) return languageModel
  const env = getProfileAssistEnv()
  languageModel = env && createDeepSeek({ apiKey: env.DEEPSEEK_API_KEY })(env.PROFILE_ASSIST_MODEL)
  return languageModel
}

const logAssistantAiCall: AssistantAiCallSink = (call) => {
  const line = JSON.stringify({ ...call, at: new Date().toISOString() })
  if (call.outcome === "failed") console.error(line)
  else console.info(line)
}

export function getAssistantAi(): AssistantAi | null {
  if (center !== undefined) return center
  const env = getProfileAssistEnv()
  center =
    env &&
    createAssistantAi({
      model: createDeepSeek({ apiKey: env.DEEPSEEK_API_KEY })(env.PROFILE_ASSIST_MODEL),
      maxOutputTokens: env.PROFILE_ASSIST_MAX_OUTPUT_TOKENS,
      onCall: logAssistantAiCall,
    })
  return center
}
