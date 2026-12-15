"use client"

import {
  BookmarkIcon,
  CircleCheckBigIcon,
  EllipsisIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Undo2Icon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { BAR_FEEDBACK, MORE_FEEDBACK } from "@/modules/matching/constants/feed"
import { isActiveFeedback, isBusy } from "@/modules/matching/hooks/feedback-state"
import type { useOpportunityFeedback } from "@/modules/matching/hooks/use-opportunity-feedback"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"

type Feedback = ReturnType<typeof useOpportunityFeedback>

const BAR_ICONS: Record<(typeof BAR_FEEDBACK)[number], LucideIcon> = {
  saved: BookmarkIcon,
  interested: ThumbsUpIcon,
  not_interested: ThumbsDownIcon,
  already_applied: CircleCheckBigIcon,
}

export function OpportunityHeaderActions({ feedback, title }: { feedback: Feedback; title: string }) {
  const t = useTranslations("matching.actions")
  const { view, record } = feedback
  const busy = isBusy(view)
  const dismissed = isActiveFeedback(view, "dismissed")

  return (
    <div className="flex shrink-0 items-center">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button type="button" variant="ghost" size="icon" className="rounded-md text-muted-foreground" disabled={busy} />}
          aria-label={t("moreFor", { title })}
        >
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-md shadow-none">
          {MORE_FEEDBACK.map((kind) => (
            <DropdownMenuItem key={kind} className="cursor-pointer rounded-md" onClick={() => void record(kind)}>
              {t(`kinds.${kind}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-md text-muted-foreground"
        aria-label={t("dismissFor", { title })}
        aria-pressed={dismissed}
        aria-busy={view.pending === "dismissed"}
        disabled={busy || dismissed}
        onClick={() => void record("dismissed")}
      >
        {view.pending === "dismissed" ? <Spinner /> : <XIcon aria-hidden />}
      </Button>
    </div>
  )
}

export function OpportunityFeedbackStatus({ feedback }: { feedback: Feedback }) {
  const t = useTranslations("matching.actions")
  const { view, error, undo } = feedback
  const status =
    view.pending === "undo" ? t("undoing") : view.lastFeedback ? t("recorded", { feedback: t(`kinds.${view.lastFeedback.kind}`) }) : null

  return (
    <>
      <div aria-live="polite" className="empty:hidden">
        {status ? (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{status}</span>
            {view.lastFeedback && view.pending !== "undo" ? (
              <Button type="button" variant="link" className="h-auto p-0 text-xs" disabled={isBusy(view)} onClick={() => void undo()}>
                <Undo2Icon data-icon="inline-start" aria-hidden />
                {t("undo")}
              </Button>
            ) : null}
          </p>
        ) : null}
      </div>
      <MatchingErrorMessage error={error} />
    </>
  )
}

export function OpportunityActionBar({ feedback, title }: { feedback: Feedback; title: string }) {
  const t = useTranslations("matching.actions")
  const { view, record } = feedback
  const busy = isBusy(view)

  const button = (kind: (typeof BAR_FEEDBACK)[number]) => {
    const Icon = BAR_ICONS[kind]
    const active = isActiveFeedback(view, kind)
    const pending = view.pending === kind
    return (
      <Button
        key={kind}
        type="button"
        variant="ghost"
        className={cn(
          "h-11 min-w-0 flex-1 flex-col gap-0.5 rounded-md px-1 text-xs font-medium text-muted-foreground sm:flex-row sm:gap-1.5 sm:text-sm",
          active && "text-brand hover:text-brand",
        )}
        aria-pressed={active}
        aria-busy={pending}
        disabled={busy || active}
        onClick={() => void record(kind)}
      >
        {pending ? <Spinner /> : <Icon className={cn("size-4", active && "fill-brand/15")} aria-hidden />}
        <span className="max-w-full truncate">{t(`bar.${kind}`)}</span>
      </Button>
    )
  }

  return (
    <div role="group" aria-label={t("label", { title })} className="flex items-stretch gap-0.5 border-t py-1">
      {BAR_FEEDBACK.map(button)}
    </div>
  )
}
