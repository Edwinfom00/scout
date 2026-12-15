"use client"

import {
  ArrowUpIcon,
  CheckIcon,
  GlobeIcon,
  HouseWifiIcon,
  SearchIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useTransition } from "react"
import {
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
} from "@/components/ai-elements/confirmation"
import { MessageResponse } from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type {
  CollectionSearchOutput,
  OpportunityFeedFilters,
  SearchAssistantMessage,
  SearchAssistantScope,
} from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { SEARCH_ASSISTANT_LIMITS, SEARCH_ASSISTANT_SCOPES } from "@/modules/matching/constants/search-assistant"
import { DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters"
import { feedHrefOf } from "@/modules/matching/hooks/search-assistant-scope"
import { useSearchAssistant, type SearchAssistant } from "@/modules/matching/hooks/use-search-assistant"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { useOpportunitiesWorkspace } from "@/modules/matching/ui/components/opportunities-workspace"

const SUGGESTION_KEYS = ["remote", "senior", "data"] as const

type MessagePart = SearchAssistantMessage["parts"][number]

type CollectionPart = Extract<MessagePart, { type: "tool-search_collection" }>

type WebSearchPart = Extract<MessagePart, { type: "tool-search_web" }>

function useFeedNavigation() {
  const router = useRouter()
  const pathname = usePathname()
  const [, startNavigating] = useTransition()
  return (filters: OpportunityFeedFilters) =>
    startNavigating(() => router.replace(feedHrefOf(pathname, filters), { scroll: false }))
}

function ScopeChips({ assistant }: { assistant: SearchAssistant }) {
  const t = useTranslations("matching.assistant")
  return (
    <div role="group" aria-label={t("scopeLabel")} className="flex items-center gap-0.5 rounded-md bg-muted/70 p-0.5">
      {SEARCH_ASSISTANT_SCOPES.map((scope: SearchAssistantScope) => (
        <button
          key={scope}
          type="button"
          aria-pressed={assistant.scope === scope}
          onClick={() => assistant.setScope(scope)}
          className={cn(
            "h-7 shrink-0 rounded-[5px] px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none",
            assistant.scope === scope && "bg-background text-foreground ring-1 ring-foreground/10",
          )}
        >
          {t(`scopes.${scope}`)}
        </button>
      ))}
    </div>
  )
}

function RemoteToggle({ assistant }: { assistant: SearchAssistant }) {
  const t = useTranslations("matching.assistant")
  return (
    <button
      type="button"
      aria-pressed={assistant.remoteOnly}
      onClick={() => assistant.setRemoteOnly(!assistant.remoteOnly)}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:text-foreground motion-reduce:transition-none",
        assistant.remoteOnly && "bg-brand/10 text-brand ring-brand/40 hover:text-brand",
      )}
    >
      <HouseWifiIcon className="size-3.5" aria-hidden />
      {t("remoteOnly")}
    </button>
  )
}

function CollectionResult({ part, onShow }: { part: CollectionPart; onShow: (filters: OpportunityFeedFilters) => void }) {
  const t = useTranslations("matching.assistant")
  if (part.state === "output-error") return <p className="text-sm text-destructive">{t("toolFailed")}</p>
  if (part.state !== "output-available") return <Shimmer className="text-sm">{t("searchingCollection")}</Shimmer>
  const output: CollectionSearchOutput = part.output
  if (!output.ok) return <MatchingErrorMessage error={output.error} />
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <SearchIcon className="size-3.5 text-muted-foreground" aria-hidden />
        {t("collectionFound", { count: output.total })}
      </p>
      {output.total > 0 ? (
        <Button type="button" variant="ghost" size="sm" className="h-7 rounded-md text-brand" onClick={() => onShow(output.filters)}>
          {t("showInFeed")}
        </Button>
      ) : null}
    </div>
  )
}

function WebSearchStep({ part, assistant }: { part: WebSearchPart; assistant: SearchAssistant }) {
  const t = useTranslations("matching.assistant")
  const { openPanel } = useOpportunitiesWorkspace()
  const terms = part.input?.terms ?? []
  const approvalId = "approval" in part && part.approval ? part.approval.id : null

  if (part.state === "input-streaming" || part.state === "input-available") return <Shimmer className="text-sm">{t("preparingWebSearch")}</Shimmer>
  if (part.state === "output-error") return <p className="text-sm text-destructive">{t("toolFailed")}</p>
  if (part.state === "output-available" && !part.output.ok) return <MatchingErrorMessage error={part.output.error} />

  return (
    <Confirmation approval={part.approval} state={part.state} className="rounded-md">
      <ConfirmationTitle className="flex flex-col gap-2">
        <ConfirmationRequest>
          <span className="flex items-center gap-2 font-medium text-foreground">
            <GlobeIcon className="size-4 text-brand" aria-hidden />
            {t("webSearchRequest")}
          </span>
          <span className="block text-muted-foreground">{t("webSearchHint")}</span>
        </ConfirmationRequest>
        <ConfirmationAccepted>
          <span className="flex items-center gap-2 text-foreground">
            <CheckIcon className="size-4 text-brand" aria-hidden />
            {part.state === "output-available" ? t("webSearchStarted") : t("webSearchStarting")}
          </span>
        </ConfirmationAccepted>
        <ConfirmationRejected>
          <span className="flex items-center gap-2 text-muted-foreground">
            <XIcon className="size-4" aria-hidden />
            {t("webSearchDenied")}
          </span>
        </ConfirmationRejected>
        {terms.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {terms.map((term) => (
              <span key={term} className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                {term}
              </span>
            ))}
          </span>
        ) : null}
      </ConfirmationTitle>
      <ConfirmationActions>
        <ConfirmationAction variant="outline" onClick={() => approvalId && assistant.respond(approvalId, false)}>
          {t("deny")}
        </ConfirmationAction>
        <ConfirmationAction className="bg-brand text-white hover:bg-brand/90" onClick={() => approvalId && assistant.respond(approvalId, true)}>
          <GlobeIcon aria-hidden />
          {t("approve")}
        </ConfirmationAction>
      </ConfirmationActions>
      {part.state === "output-available" ? (
        <Button type="button" variant="ghost" size="sm" className="h-7 self-start rounded-md px-2 text-brand" onClick={() => openPanel("run")}>
          {t("viewProgress")}
        </Button>
      ) : null}
    </Confirmation>
  )
}

function latestTurnOf(messages: readonly SearchAssistantMessage[]) {
  const start = messages.findLastIndex((message) => message.role === "user")
  if (start === -1) return null
  const prompt = messages[start].parts.map((part) => (part.type === "text" ? part.text : "")).join("")
  const parts = messages.slice(start + 1).flatMap((message) => message.parts)
  return { prompt, parts }
}

function TurnPart({ part, assistant, onShow }: { part: MessagePart; assistant: SearchAssistant; onShow: (filters: OpportunityFeedFilters) => void }) {
  if (part.type === "text") return part.text ? <MessageResponse className="text-sm text-muted-foreground">{part.text}</MessageResponse> : null
  if (part.type === "tool-search_collection") return <CollectionResult part={part} onShow={onShow} />
  if (part.type === "tool-search_web") return <WebSearchStep part={part} assistant={assistant} />
  return null
}

function AssistantError({ assistant, prompt, onShow }: { assistant: SearchAssistant; prompt: string; onShow: (filters: OpportunityFeedFilters) => void }) {
  const t = useTranslations("matching.assistant")
  if (assistant.error === null) return null
  const keyword = prompt.replace(/\s+/g, " ").trim().slice(0, SEARCH_ASSISTANT_LIMITS.keywordLength)
  const offersKeyword = keyword !== "" && (assistant.error === "ai_not_allowed" || assistant.error === "assistant_unavailable")
  return (
    <div role="alert" className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground">{t(`errors.${assistant.error}`)}</p>
      {offersKeyword ? (
        <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-md" onClick={() => onShow({ ...DEFAULT_FEED_FILTERS, query: keyword })}>
          <SearchIcon aria-hidden />
          {t("keywordFallback", { query: keyword })}
        </Button>
      ) : null}
    </div>
  )
}

function SearchResultStrip({ assistant, onShow }: { assistant: SearchAssistant; onShow: (filters: OpportunityFeedFilters) => void }) {
  const t = useTranslations("matching.assistant")
  const turn = latestTurnOf(assistant.messages)
  if (turn === null) return null
  const waiting = assistant.busy && turn.parts.length === 0
  return (
    <div className="flex flex-col gap-2.5 border-t border-foreground/10 px-4 py-3" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-xs text-muted-foreground">“{turn.prompt}”</p>
        <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 rounded-md text-muted-foreground" aria-label={t("clear")} onClick={assistant.reset}>
          <XIcon aria-hidden />
        </Button>
      </div>
      {waiting ? <Shimmer className="text-sm">{t("searchingCollection")}</Shimmer> : null}
      {turn.parts.map((part, index) => (
        <TurnPart key={index} part={part} assistant={assistant} onShow={onShow} />
      ))}
      <AssistantError assistant={assistant} prompt={turn.prompt} onShow={onShow} />
    </div>
  )
}

export function OpportunitySearchAssistant() {
  const t = useTranslations("matching.assistant")
  const { search } = useOpportunitiesWorkspace()
  const showInFeed = useFeedNavigation()
  const assistant = useSearchAssistant({
    onCollectionResult: (output) => showInFeed(output.filters),
    onWebSearchStarted: (runId) => void search.follow(runId),
  })
  const active = assistant.messages.length > 0

  const submit = (text: string) => {
    const prompt = text.trim()
    if (prompt === "" || assistant.busy) return
    void assistant.send(prompt)
  }

  return (
    <section aria-label={t("label")} className="flex flex-col gap-2">
      <div className={cn(CARD_CLASS, "overflow-hidden")}>
        <PromptInput
          onSubmit={({ text }) => submit(text)}
          className="**:data-[slot=input-group]:rounded-none **:data-[slot=input-group]:border-0 **:data-[slot=input-group]:bg-transparent **:data-[slot=input-group]:shadow-none **:data-[slot=input-group]:ring-0"
        >
          <PromptInputBody>
            <PromptInputTextarea
              aria-label={t("label")}
              placeholder={active ? t("followUpPlaceholder") : t("placeholder")}
              maxLength={SEARCH_ASSISTANT_LIMITS.promptCharacters}
              className="min-h-14 px-4 pt-3.5 text-sm"
            />
          </PromptInputBody>
          <PromptInputFooter className="gap-3 px-3 pb-3">
            <PromptInputTools className="min-w-0 gap-2 overflow-x-auto scrollbar-none">
              <ScopeChips assistant={assistant} />
              <RemoteToggle assistant={assistant} />
            </PromptInputTools>
            <div className="flex shrink-0 items-center gap-2">
              {assistant.matches !== null ? (
                <span className="hidden font-mono text-xs text-muted-foreground tabular-nums sm:inline">{t("matches", { count: assistant.matches })}</span>
              ) : null}
              <PromptInputSubmit
                status={assistant.status}
                onStop={assistant.stop}
                size="sm"
                aria-label={assistant.busy ? t("stop") : t("submit")}
                className="h-8 rounded-md bg-brand px-3 text-white hover:bg-brand/90"
              >
                {assistant.busy ? <SquareIcon className="size-3.5" aria-hidden /> : <ArrowUpIcon className="size-4" aria-hidden />}
                <span className="hidden sm:inline">{assistant.busy ? t("stop") : t("submit")}</span>
              </PromptInputSubmit>
            </div>
          </PromptInputFooter>
        </PromptInput>
        <SearchResultStrip assistant={assistant} onShow={showInFeed} />
      </div>
      {active ? null : (
        <Suggestions>
          {SUGGESTION_KEYS.map((key) => (
            <Suggestion
              key={key}
              suggestion={t(`suggestions.${key}`)}
              onClick={submit}
              className="h-7 rounded-md px-2.5 text-xs font-normal text-muted-foreground"
            />
          ))}
        </Suggestions>
      )}
    </section>
  )
}
