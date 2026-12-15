"use client"

import {
  ArrowUpIcon,
  ChevronUpIcon,
  EllipsisIcon,
  EraserIcon,
  Maximize2Icon,
  Minimize2Icon,
  Settings2Icon,
  SquarePenIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { settingsHref } from "@/components/workspace/workspace-routes"
import { useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { AgentDockIdentity, AgentDockMessage } from "@/modules/workspace/@types"
import { AgentDockConversation } from "@/modules/workspace/ui/components/agent-dock-conversation"

const PROMPT_MAX_LENGTH = 2000

const MOBILE_DOCK_QUERY = "(max-width: 1023px)"

function accentStyle(agent: AgentDockIdentity) {
  if (!agent.accent) return undefined
  return {
    "--agent-accent": agent.accent.light,
    "--agent-accent-dark": agent.accent.dark,
  } as React.CSSProperties
}

function useLockPageScrollOnMobile(isOpen: boolean) {
  useEffect(() => {
    if (!isOpen || !window.matchMedia(MOBILE_DOCK_QUERY).matches) return
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = previousOverflow
    }
  }, [isOpen])
}

function DockAvatar({ agent }: { agent: AgentDockIdentity }) {
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar className="size-8 bg-muted">
        <AvatarImage src={agent.avatarImage} alt="" />
      </Avatar>
      <span
        aria-hidden
        className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-popover bg-(--agent-accent,var(--brand)) dark:bg-(--agent-accent-dark,var(--brand))"
      />
    </span>
  )
}

function DockButton({
  label,
  onClick,
  expanded,
  className,
  children,
}: {
  label: string
  onClick: () => void
  expanded?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className={cn("rounded-md text-muted-foreground max-lg:size-9", className)}
            aria-label={label}
            aria-expanded={expanded}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function DockMoreMenu({ canClear, onClear }: { canClear: boolean; onClear: () => void }) {
  const t = useTranslations("workspace.agentDock")
  const router = useRouter()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-md text-muted-foreground"
            aria-label={t("more")}
          />
        }
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-56 rounded-md">
        <DropdownMenuItem disabled={!canClear} onClick={onClear}>
          <EraserIcon />
          {t("clear")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push(settingsHref("persona"))}>
          <Settings2Icon />
          {t("settings")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AgentComposer({
  agent,
  hasMessages,
  onSend,
}: {
  agent: AgentDockIdentity
  hasMessages: boolean
  onSend: (text: string) => void
}) {
  const t = useTranslations("workspace.agentDock")
  const [message, setMessage] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const canSend = message.trim().length > 0

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!canSend) return
    onSend(message.trim())
    setMessage("")
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={submit}
      className="m-2 flex flex-col gap-2 rounded-md border bg-card p-2 focus-within:ring-2 focus-within:ring-ring/30 max-lg:mx-3 max-lg:mb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <label htmlFor="agent-dock-message" className="sr-only">
        {t("inputLabel", { name: agent.name })}
      </label>
      <textarea
        id="agent-dock-message"
        ref={textareaRef}
        rows={1}
        value={message}
        maxLength={PROMPT_MAX_LENGTH}
        placeholder={hasMessages ? t("replyPlaceholder") : t("placeholder", { name: agent.name })}
        onChange={(event) => setMessage(event.target.value)}
        onKeyDown={onKeyDown}
        className="field-sizing-content max-h-40 min-h-8 w-full resize-none bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground/70"
      />
      <div className="flex items-center justify-end gap-1">
        <Button
          type="submit"
          size="icon-sm"
          className="rounded-md"
          aria-label={t("send")}
          disabled={!canSend}
        >
          <ArrowUpIcon />
        </Button>
      </div>
    </form>
  )
}

export function AgentDock({ agent }: { agent: AgentDockIdentity }) {
  const t = useTranslations("workspace.agentDock")
  const [isOpen, setIsOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [messages, setMessages] = useState<AgentDockMessage[]>([])
  const toggleLabel = isOpen ? t("minimize") : t("open")

  const send = (text: string) => {
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text },
      { id: crypto.randomUUID(), role: "assistant", text: t("previewReply") },
    ])
  }

  useLockPageScrollOnMobile(isOpen)

  const startNewChat = () => {
    setMessages([])
    setIsOpen(true)
  }

  return (
    <section
      aria-label={t("panelLabel", { name: agent.name })}
      style={accentStyle(agent)}
      className={cn(
        "fixed z-40 flex flex-col overflow-hidden bg-popover text-popover-foreground transition-[width,height] duration-300 ease-out motion-reduce:transition-none",
        "lg:right-4 lg:bottom-0 lg:rounded-t-md lg:border lg:border-b-0 lg:shadow-[0_-6px_28px_-10px_rgb(0_0_0/0.22)] xl:right-8",
        !isOpen &&
          "right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] h-12 rounded-t-md border border-b-0 shadow-[0_-6px_20px_-10px_rgb(0_0_0/0.25)] lg:h-14 lg:w-[18rem]",
        isOpen && "max-lg:inset-0 max-lg:z-50 max-lg:h-dvh max-lg:w-full max-lg:animate-in max-lg:fade-in-0 max-lg:slide-in-from-bottom-6",
        isOpen && !isExpanded && "lg:h-[min(36rem,calc(100svh-5rem))] lg:w-100",
        isOpen && isExpanded && "lg:h-[calc(100svh-5rem)] lg:w-160",
      )}
    >
      <header
        className={cn(
          "flex shrink-0 items-center gap-0.5 pr-2 pl-1.5 lg:h-14",
          isOpen ? "h-14 border-b max-lg:box-content max-lg:pt-[env(safe-area-inset-top)]" : "h-12",
        )}
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={toggleLabel}
          onClick={() => setIsOpen((open) => !open)}
          className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-11"
        >
          <DockAvatar agent={agent} />
          <span className={cn("flex min-w-0 flex-col", !isOpen && "max-lg:sr-only")}>
            <span className="truncate text-sm font-semibold">{t("title")}</span>
            {isOpen ? (
              <span className="truncate text-xs text-muted-foreground">{agent.name}</span>
            ) : null}
          </span>
        </button>
        <div className={cn("flex items-center gap-0.5", !isOpen && "max-lg:hidden")}>
          <DockMoreMenu canClear={messages.length > 0} onClear={() => setMessages([])} />
          <DockButton label={t("newChat")} onClick={startNewChat}>
            <SquarePenIcon />
          </DockButton>
          {isOpen ? (
            <DockButton
              label={isExpanded ? t("collapse") : t("expand")}
              onClick={() => setIsExpanded((expanded) => !expanded)}
              className="max-lg:hidden"
            >
              {isExpanded ? <Minimize2Icon /> : <Maximize2Icon />}
            </DockButton>
          ) : null}
        </div>
        <DockButton label={toggleLabel} expanded={isOpen} onClick={() => setIsOpen((open) => !open)}>
          <ChevronUpIcon
            className={cn("transition-transform motion-reduce:transition-none", isOpen && "rotate-180")}
          />
        </DockButton>
      </header>
      {isOpen ? (
        <>
          <div className="flex min-h-0 flex-1 flex-col">
            <AgentDockConversation agent={agent} messages={messages} onPick={send} />
          </div>
          <AgentComposer agent={agent} hasMessages={messages.length > 0} onSend={send} />
        </>
      ) : null}
    </section>
  )
}
