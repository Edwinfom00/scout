"use client"

import {
  CheckIcon,
  CompassIcon,
  CopyIcon,
  TargetIcon,
  UserRoundPenIcon,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import { MessageResponse } from "@/components/ai-elements/message"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { AgentDockIdentity, AgentDockMessage } from "@/modules/workspace/@types"

const SUGGESTION_ICONS = {
  bestFits: TargetIcon,
  searchFocus: CompassIcon,
  profileGaps: UserRoundPenIcon,
} as const satisfies Record<string, LucideIcon>

const SUGGESTION_KEYS = Object.keys(SUGGESTION_ICONS) as (keyof typeof SUGGESTION_ICONS)[]

const COPY_RESET_MS = 1500

export function AgentMark({ agent, className }: { agent: AgentDockIdentity; className?: string }) {
  return (
    <Avatar className={cn("size-5 bg-muted", className)}>
      <AvatarImage src={agent.avatarImage} alt="" />
    </Avatar>
  )
}

function CopyReply({ text }: { text: string }) {
  const t = useTranslations("workspace.agentDock")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPY_RESET_MS)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      className="rounded-md text-muted-foreground"
      aria-label={copied ? t("copied") : t("copy")}
      onClick={() => void copy()}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex animate-in flex-col items-end gap-1.5 fade-in-0 slide-in-from-bottom-1 duration-200">
      <p className="max-w-[85%] rounded-md bg-muted px-3 py-2 text-[13px] leading-5 whitespace-pre-wrap">
        {text}
      </p>
    </div>
  )
}

function AssistantReply({ text }: { text: string }) {
  return (
    <div className="flex animate-in flex-col gap-2 text-[13px] leading-6 text-foreground/90 fade-in-0 duration-200">
      <MessageResponse>{text}</MessageResponse>
      <div className="flex items-center gap-0.5">
        <CopyReply text={text} />
      </div>
    </div>
  )
}

function AgentDockWelcome({
  agent,
  onPick,
}: {
  agent: AgentDockIdentity
  onPick: (text: string) => void
}) {
  const t = useTranslations("workspace.agentDock")

  return (
    <div className="flex flex-1 flex-col items-center justify-end gap-4 px-6 pb-6 text-center">
      <div className="flex flex-col items-center gap-1.5">
        <AgentMark agent={agent} className="mb-2 size-9" />
        <h2 className="text-sm font-semibold">{t("welcomeTitle", { name: agent.name })}</h2>
        <p className="max-w-sm text-[13px] text-pretty text-muted-foreground">
          {t("welcomeDescription")}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {SUGGESTION_KEYS.map((key) => {
          const Icon = SUGGESTION_ICONS[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => onPick(t(`suggestions.${key}`))}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 text-xs font-medium text-foreground/85 outline-none transition-colors hover:border-(--agent-accent,var(--brand))/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 max-md:h-9 max-md:px-3.5 max-md:text-[13px]"
            >
              <Icon aria-hidden="true" className="size-3.5 text-muted-foreground" />
              {t(`suggestions.${key}`)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function AgentDockConversation({
  agent,
  messages,
  onPick,
}: {
  agent: AgentDockIdentity
  messages: AgentDockMessage[]
  onPick: (text: string) => void
}) {
  if (messages.length === 0) return <AgentDockWelcome agent={agent} onPick={onPick} />

  return (
    <Conversation className="min-h-0">
      <ConversationContent
        scrollClassName="no-scrollbar [&::-webkit-scrollbar]:hidden"
        className="gap-5 px-4 py-4"
      >
        {messages.map((message) =>
          message.role === "user" ? (
            <UserBubble key={message.id} text={message.text} />
          ) : (
            <AssistantReply key={message.id} text={message.text} />
          ),
        )}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  )
}
