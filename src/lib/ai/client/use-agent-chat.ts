"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai"
import { useState } from "react"

export function useAgentChat<Message extends UIMessage>({ api }: { api: string }) {
  const [transport] = useState(() => new DefaultChatTransport<Message>({ api }))
  return useChat<Message>({ transport, sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses })
}
