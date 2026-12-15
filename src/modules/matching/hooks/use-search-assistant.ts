"use client"

import { useEffect, useRef, useState } from "react"
import { useAgentChat } from "@/lib/ai/client/use-agent-chat"
import type { CollectionSearchOutput, SearchAssistantMessage, SearchAssistantScope } from "@/modules/matching/@types"
import { searchAssistantErrorOf } from "@/modules/matching/hooks/search-assistant-scope"

const SEARCH_ASSISTANT_API = "/api/opportunities/assistant"

type SearchAssistantHandlers = {
  onCollectionResult: (output: Extract<CollectionSearchOutput, { ok: true }>) => void
  onWebSearchStarted: (runId: string) => void
}

function settledOutputs(messages: readonly SearchAssistantMessage[]) {
  return messages.flatMap((message) =>
    message.parts.flatMap((part) =>
      (part.type === "tool-search_collection" || part.type === "tool-search_web") && part.state === "output-available" ? [part] : [],
    ),
  )
}

export function useSearchAssistant({ onCollectionResult, onWebSearchStarted }: SearchAssistantHandlers) {
  const [scope, setScope] = useState<SearchAssistantScope>("all")
  const [remoteOnly, setRemoteOnly] = useState(false)
  const handled = useRef(new Set<string>())
  const handlers = useRef({ onCollectionResult, onWebSearchStarted })

  useEffect(() => {
    handlers.current = { onCollectionResult, onWebSearchStarted }
  })

  const chat = useAgentChat<SearchAssistantMessage>({ api: SEARCH_ASSISTANT_API })

  useEffect(() => {
    for (const part of settledOutputs(chat.messages)) {
      if (handled.current.has(part.toolCallId)) continue
      handled.current.add(part.toolCallId)
      if (part.type === "tool-search_collection" && part.output.ok) handlers.current.onCollectionResult(part.output)
      if (part.type === "tool-search_web" && part.output.ok) handlers.current.onWebSearchStarted(part.output.runId)
    }
  }, [chat.messages])

  const lastCollection = chat.messages
    .flatMap((message) => message.parts)
    .findLast((part) => part.type === "tool-search_collection" && part.state === "output-available" && part.output.ok)

  return {
    messages: chat.messages,
    status: chat.status,
    error: searchAssistantErrorOf(chat.error),
    busy: chat.status === "submitted" || chat.status === "streaming",
    scope,
    setScope,
    remoteOnly,
    setRemoteOnly,
    matches: lastCollection?.type === "tool-search_collection" && lastCollection.state === "output-available" && lastCollection.output.ok ? lastCollection.output.total : null,
    send: (text: string) => {
      chat.clearError()
      return chat.sendMessage({ text, metadata: { scope, remoteOnly } })
    },
    respond: (approvalId: string, approved: boolean) => chat.addToolApprovalResponse({ id: approvalId, approved }),
    stop: chat.stop,
    reset: () => {
      void chat.stop()
      chat.clearError()
      chat.setMessages([])
    },
  }
}

export type SearchAssistant = ReturnType<typeof useSearchAssistant>
