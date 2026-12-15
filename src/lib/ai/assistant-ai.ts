import "server-only"
import { generateText, Output, type LanguageModel } from "ai"
import type { z } from "zod"

const REQUEST_TIMEOUT_MS = 30_000

export type AssistantAiAction<Input> = {
  name: string
  instructions: string | (() => string)
  schema: z.ZodType
  prompt: (input: Input) => string
  timeoutMs?: number
  maxOutputTokens?: number
}

export type AssistantAiCall = {
  type: "assistant_ai.call"
  action: string
  outcome: "succeeded" | "failed"
  durationMs: number
  inputTokens: number | null
  outputTokens: number | null
  error: string | null
}

export type AssistantAiCallSink = (call: AssistantAiCall) => void

export type AssistantAiUsage = {
  inputTokens: number | null
  outputTokens: number | null
  durationMs: number
}

export type AssistantAi = {
  run: <Input>(action: AssistantAiAction<Input>, input: Input) => Promise<unknown>
  runWithUsage?: <Input>(action: AssistantAiAction<Input>, input: Input) => Promise<{ output: unknown; usage: AssistantAiUsage }>
}

export type AssistantAiOptions = {
  model: LanguageModel
  maxOutputTokens: number
  onCall?: AssistantAiCallSink
  clock?: () => number
}

export function defineAssistantAiAction<Input>(action: AssistantAiAction<Input>): AssistantAiAction<Input> {
  return action
}

export function createAssistantAi({
  model,
  maxOutputTokens,
  onCall = () => undefined,
  clock = Date.now,
}: AssistantAiOptions): AssistantAi {
  function report(call: Omit<AssistantAiCall, "type">) {
    try {
      onCall({ type: "assistant_ai.call", ...call })
    } catch {
      return
    }
  }

  async function runWithUsage<Input>(
    action: AssistantAiAction<Input>,
    input: Input,
  ): Promise<{ output: unknown; usage: AssistantAiUsage }> {
    const startedAt = clock()
    try {
      const { output, usage } = await generateText({
        model,
        output: Output.object({ schema: action.schema, name: action.name }),
        system: typeof action.instructions === "function" ? action.instructions() : action.instructions,
        prompt: action.prompt(input),
        temperature: 0,
        maxOutputTokens: action.maxOutputTokens ?? maxOutputTokens,
        maxRetries: 0,
        timeout: action.timeoutMs ?? REQUEST_TIMEOUT_MS,
      })
      report({
        action: action.name,
        outcome: "succeeded",
        durationMs: clock() - startedAt,
        inputTokens: usage.inputTokens ?? null,
        outputTokens: usage.outputTokens ?? null,
        error: null,
      })
      return {
        output,
        usage: { inputTokens: usage.inputTokens ?? null, outputTokens: usage.outputTokens ?? null, durationMs: clock() - startedAt },
      }
    } catch (error) {
      report({
        action: action.name,
        outcome: "failed",
        durationMs: clock() - startedAt,
        inputTokens: null,
        outputTokens: null,
        error: error instanceof Error ? error.name : "unknown",
      })
      throw error
    }
  }

  async function run<Input>(action: AssistantAiAction<Input>, input: Input): Promise<unknown> {
    return (await runWithUsage(action, input)).output
  }

  return { run, runWithUsage }
}
