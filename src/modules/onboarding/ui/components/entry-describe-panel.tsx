"use client"

import { useSyncExternalStore } from "react"
import Image from "next/image"
import { CheckIcon, SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import { PERSONA_ACCENT_CLASS } from "@/modules/onboarding/ui/components/persona-accent"
import type { ProfileEntryKind } from "@/modules/professional-profile/@types"

export type DescribeAgent = {
  name: string
  avatarImage: string
  style: React.CSSProperties
}

const DESCRIBE_HINTS = {
  experience: ["title", "organization", "dates", "place", "work"],
  education: ["qualification", "institution", "fieldOfStudy", "years"],
  project: ["name", "role", "dates", "work", "tools"],
  certification: ["name", "issuer", "issued", "expires"],
  about: ["title", "work", "strengths", "goal"],
  languages: ["name", "level"],
} as const satisfies Record<ProfileEntryKind, readonly string[]>

const ESSENTIAL_HINT_COUNT = 2
const COUNTER_VISIBLE_RATIO = 0.8

type EntryDescribePanelProps = {
  kind: ProfileEntryKind
  describe: EntryDescribe
  agent: DescribeAgent
}

function subscribeNothing() {
  return () => {}
}

function readModifierLabel() {
  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl"
}

function useModifierLabel() {
  return useSyncExternalStore(subscribeNothing, readModifierLabel, () => "Ctrl")
}

export function AgentAvatar({ agent, size }: { agent: DescribeAgent; size: "sm" | "md" }) {
  const dimension = size === "sm" ? 20 : 24
  return (
    <span
      style={agent.style}
      className={cn(
        PERSONA_ACCENT_CLASS,
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-background ring-1 ring-(--persona-accent)/60",
        size === "sm" ? "size-5" : "size-6",
      )}
    >
      {agent.avatarImage ? (
        <Image src={agent.avatarImage} alt="" width={dimension} height={dimension} unoptimized />
      ) : (
        <SparklesIcon aria-hidden="true" className="size-3 text-brand" />
      )}
    </span>
  )
}

export function EntryDescribePanel({ kind, describe, agent }: EntryDescribePanelProps) {
  const t = useTranslations("onboarding.profile.describe")
  const modifier = useModifierLabel()
  const fieldLabel = (field: string) => t(`fields.${kind}.${field}` as never)
  const panelId = `describe-${kind}`

  if (describe.isOpen) {
    const { descriptionMin, descriptionMax } = describe.limits
    const count = describe.description.trim().length
    const remaining = Math.max(0, descriptionMin - count)
    const ready = remaining === 0
    const showCounter = !ready || count >= descriptionMax * COUNTER_VISIBLE_RATIO
    const missingEssentials = describe.error === "nothing_found"
    const errorMessage = describe.error
      ? missingEssentials
        ? t(`nothingFound.${kind}`)
        : t(`errors.${describe.error}`, { min: descriptionMin, max: descriptionMax, name: agent.name })
      : null

    return (
      <section
        aria-labelledby={`${panelId}-title`}
        aria-busy={describe.isPending}
        style={agent.style}
        className={cn(
          PERSONA_ACCENT_CLASS,
          "relative mb-4 overflow-hidden rounded-md border bg-muted/30 transition-colors focus-within:border-(--persona-accent)/50 animate-in fade-in-0 slide-in-from-top-1 duration-150",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 top-0 h-px bg-(--persona-accent)/50",
            describe.isPending && "animate-pulse motion-reduce:animate-none",
          )}
        />

        <div className="flex items-center gap-2 px-3 pt-2.5">
          <AgentAvatar agent={agent} size="md" />
          <h3 id={`${panelId}-title`} className="min-w-0 flex-1 truncate text-[13px] font-medium">
            {t(`title.${kind}`, { name: agent.name })}
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="rounded-md text-muted-foreground"
            aria-label={t("cancel")}
            disabled={describe.isPending}
            onClick={describe.toggle}
          >
            <XIcon />
          </Button>
        </div>

        <div className="relative">
          <Textarea
            id={`${panelId}-input`}
            autoFocus
            rows={3}
            aria-labelledby={`${panelId}-title`}
            aria-describedby={`${panelId}-hints`}
            aria-invalid={missingEssentials || describe.error === "description_too_short"}
            value={describe.description}
            maxLength={descriptionMax}
            placeholder={t(`placeholder.${kind}`)}
            disabled={describe.isPending}
            className="field-sizing-content max-h-56 min-h-20 resize-none rounded-none border-none bg-transparent px-3 py-2 text-sm leading-6 shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0 aria-invalid:ring-0 disabled:opacity-40 dark:bg-transparent"
            onChange={(event) => describe.setDescription(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return
              event.preventDefault()
              describe.generate()
            }}
          />
          {describe.isPending ? (
            <div
              role="status"
              className="absolute inset-0 flex items-center justify-center animate-in fade-in-0 duration-150"
            >
              <span className="flex items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-xs font-medium shadow-xs">
                <Spinner className="size-3.5 text-(--persona-accent)" />
                {t("reading", { name: agent.name })}
              </span>
            </div>
          ) : null}
        </div>

        <p id={`${panelId}-hints`} className="px-3 pb-2.5 text-xs leading-5 text-muted-foreground">
          <span>{t("hintsLabel")} </span>
          {DESCRIBE_HINTS[kind].map((hint, index) => (
            <span key={hint}>
              {index > 0 ? <span aria-hidden="true"> · </span> : null}
              <span
                className={cn(
                  missingEssentials && index < ESSENTIAL_HINT_COUNT && "font-medium text-destructive",
                )}
              >
                {t(`hints.${kind}.${hint}` as never)}
              </span>
            </span>
          ))}
        </p>

        {errorMessage ? (
          <div className="px-3 pb-2.5">
            <FormMessage message={errorMessage} className="animate-in fade-in-0 duration-150" />
          </div>
        ) : null}

        <div className="flex items-center gap-2 border-t bg-background/60 py-1.5 pr-1.5 pl-3">
          <span aria-live="polite" className="mr-auto text-xs text-muted-foreground tabular-nums">
            {showCounter
              ? ready
                ? t("count", { count, max: descriptionMax })
                : t("remaining", { count: remaining })
              : null}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 rounded-md text-muted-foreground"
            disabled={describe.isPending}
            onClick={describe.toggle}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-7 gap-1.5 rounded-md"
            disabled={describe.isPending || !ready}
            aria-busy={describe.isPending}
            onClick={describe.generate}
          >
            {describe.isPending ? <Spinner data-icon="inline-start" /> : <SparklesIcon data-icon="inline-start" />}
            {describe.isPending ? t("pending") : t("generate")}
            <Kbd className="hidden h-4 bg-primary-foreground/15 px-1 text-[10px] text-primary-foreground sm:inline-flex">
              {modifier}↵
            </Kbd>
          </Button>
        </div>
      </section>
    )
  }

  if (describe.unknownFields === null) return null

  return (
    <div
      role="status"
      style={agent.style}
      className={cn(
        PERSONA_ACCENT_CLASS,
        "mb-4 flex items-start gap-2.5 rounded-md border bg-muted/30 px-3 py-2 text-xs animate-in fade-in-0 duration-150",
      )}
    >
      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-(--persona-accent)/15 text-(--persona-accent)">
        <CheckIcon aria-hidden="true" className="size-3" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-medium">{t("result", { name: agent.name })}</p>
        {describe.unknownFields.length > 0 ? (
          <p className="text-pretty text-muted-foreground">
            {t("notFound", { fields: describe.unknownFields.map(fieldLabel).join(", ") })}
          </p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="-my-0.5 rounded-md text-muted-foreground"
        aria-label={t("dismiss")}
        onClick={describe.dismissResult}
      >
        <XIcon />
      </Button>
    </div>
  )
}
