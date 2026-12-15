import "server-only"
import { createAgentUIStreamResponse, isStepCount, safeValidateUIMessages, tool, ToolLoopAgent, type LanguageModel, type ToolSet, type UIMessage } from "ai"
import type { z } from "zod"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export type AgentChatTool = {
  description: string
  inputSchema: z.ZodType
  needsUserApproval: boolean
  execute(input: unknown): Promise<unknown>
}

export function defineAgentChatTool<Schema extends z.ZodType>(definition: {
  description: string
  inputSchema: Schema
  needsUserApproval?: boolean
  execute(input: z.infer<Schema>): Promise<unknown>
}): AgentChatTool {
  return {
    description: definition.description,
    inputSchema: definition.inputSchema,
    needsUserApproval: definition.needsUserApproval ?? false,
    execute: (input) => definition.execute(input as z.infer<Schema>),
  }
}

export type AgentChatLimits = {
  messages: number
  promptCharacters: number
  steps: number
  maxOutputTokens: number
}

export type AgentChatMessage = UIMessage<unknown>

export type AgentChatCall = {
  type: "agent_chat.call"
  agent: string
  steps: number
  inputTokens: number | null
  outputTokens: number | null
}

function textLengthOf(message: AgentChatMessage) {
  return message.parts.reduce((total, part) => total + (part.type === "text" ? part.text.length : 0), 0)
}

export async function validateAgentChatMessages(
  input: readonly unknown[],
  { limits, metadataSchema }: { limits: AgentChatLimits; metadataSchema?: z.ZodType },
): Promise<AgentChatMessage[] | null> {
  const result = await safeValidateUIMessages<AgentChatMessage>({ messages: input.slice(-limits.messages), metadataSchema })
  if (!result.success) return null
  if (result.data.some((message) => message.role === "user" && textLengthOf(message) > limits.promptCharacters)) return null
  return result.data
}

function guardUserText(message: AgentChatMessage, tag: string): AgentChatMessage {
  if (message.role !== "user") return message
  return { ...message, parts: message.parts.map((part) => (part.type === "text" ? { ...part, text: wrapUntrusted(tag, part.text) } : part)) }
}

type AgentChatResponseOptions = {
  agent: string
  model: LanguageModel
  instructions: string
  tools: Record<string, AgentChatTool>
  messages: readonly AgentChatMessage[]
  untrustedTag: string
  limits: AgentChatLimits
  abortSignal?: AbortSignal
  onCall?: (call: AgentChatCall) => void
}

export function respondWithAgentChat({
  agent,
  model,
  instructions,
  tools,
  messages,
  untrustedTag,
  limits,
  abortSignal,
  onCall = () => undefined,
}: AgentChatResponseOptions): Promise<Response> {
  const toolSet: ToolSet = Object.fromEntries(
    Object.entries(tools).map(([name, definition]) => [
      name,
      tool({ description: definition.description, inputSchema: definition.inputSchema, execute: (input: unknown) => definition.execute(input) }),
    ]),
  )
  const loop = new ToolLoopAgent({
    model,
    instructions,
    tools: toolSet,
    toolApproval: ({ toolCall }) => (tools[toolCall.toolName]?.needsUserApproval ? "user-approval" : undefined),
    stopWhen: isStepCount(limits.steps),
    maxOutputTokens: limits.maxOutputTokens,
    temperature: 0,
    maxRetries: 1,
    onEnd: ({ usage, steps }) => {
      try {
        onCall({ type: "agent_chat.call", agent, steps: steps.length, inputTokens: usage.inputTokens ?? null, outputTokens: usage.outputTokens ?? null })
      } catch {
        return
      }
    },
  })
  return createAgentUIStreamResponse({
    agent: loop,
    uiMessages: messages.map((message) => guardUserText(message, untrustedTag)),
    abortSignal,
  })
}
