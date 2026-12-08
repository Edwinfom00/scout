"use client"

import Image from "next/image"
import { ShieldCheckIcon, SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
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
} as const satisfies Record<ProfileEntryKind, readonly string[]>

type EntryDescribePanelProps = {
  kind: ProfileEntryKind
  describe: EntryDescribe
  agent: DescribeAgent
}

function AgentAvatar({ agent, size }: { agent: DescribeAgent; size: "sm" | "md" }) {
  const dimension = size === "sm" ? 20 : 28
  return (
    <span
      style={agent.style}
      className={cn(
        PERSONA_ACCENT_CLASS,
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-background ring-2 ring-(--persona-accent)",
        size === "sm" ? "size-5" : "size-7",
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
  const fieldLabel = (field: string) => t(`fields.${kind}.${field}` as never)
  const panelId = `describe-${kind}`

  if (describe.isOpen) {
    const count = describe.description.trim().length
    const remaining = Math.max(0, describe.limits.descriptionMin - count)
    const ready = remaining === 0
    const hints = DESCRIBE_HINTS[kind]
    const missingEssentials = describe.error === "nothing_found"
    const errorMessage = describe.error
      ? missingEssentials
        ? t(`nothingFound.${kind}`)
        : t(`errors.${describe.error}`, {
            min: describe.limits.descriptionMin,
            max: describe.limits.descriptionMax,
          })
      : null

    return (
      <section
        aria-labelledby={`${panelId}-title`}
        aria-busy={describe.isPending}
        style={agent.style}
        className={cn(
          PERSONA_ACCENT_CLASS,
          "relative mb-4 overflow-hidden rounded-lg border border-(--persona-accent)/30 bg-linear-to-b from-(--persona-accent)/7 to-transparent shadow-xs transition-shadow focus-within:border-(--persona-accent)/60 focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--persona-accent)_15%,transparent)] animate-in fade-in-0 slide-in-from-top-1 duration-200",
        )}
      >
        {describe.isPending ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-linear-to-r from-transparent via-(--persona-accent) to-transparent"
          />
        ) : null}

        <div className="flex items-start gap-2.5 px-3.5 pt-3">
          <AgentAvatar agent={agent} size="md" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h3 id={`${panelId}-title`} className="text-[13px] leading-5 font-medium">
              {t(`title.${kind}`, { name: agent.name })}
            </h3>
            <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
          </div>
          <button
            type="button"
            aria-label={t("cancel")}
            disabled={describe.isPending}
            onClick={describe.toggle}
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </button>
        </div>

        <div className="relative">
          <Textarea
            id={`${panelId}-input`}
            autoFocus
            rows={4}
            aria-labelledby={`${panelId}-title`}
            aria-describedby={`${panelId}-hints ${panelId}-hint`}
            aria-invalid={missingEssentials || describe.error === "description_too_short"}
            value={describe.description}
            maxLength={describe.limits.descriptionMax}
            placeholder={t(`placeholder.${kind}`)}
            disabled={describe.isPending}
            className="field-sizing-content max-h-64 min-h-28 resize-none rounded-none border-none bg-transparent px-3.5 py-3 text-sm leading-6 shadow-none focus-visible:ring-0 aria-invalid:ring-0 disabled:opacity-40 dark:bg-transparent"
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
              className="absolute inset-0 flex items-center justify-center gap-2 text-xs font-medium text-foreground animate-in fade-in-0 duration-200"
            >
              <span className="flex items-center gap-2 rounded-full border border-(--persona-accent)/30 bg-background/90 px-3 py-1.5 shadow-xs backdrop-blur-sm">
                <Spinner className="size-3.5 text-(--persona-accent)" />
                {t("reading")}
              </span>
            </div>
          ) : null}
        </div>

        <div id={`${panelId}-hints`} className="flex flex-wrap items-center gap-1.5 px-3.5 pb-3">
          <span className="mr-0.5 text-[11px] text-muted-foreground">{t("hintsLabel")}</span>
          {hints.map((hint, index) => (
            <span
              key={hint}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] leading-4 transition-colors",
                missingEssentials && index < 2
                  ? "border-destructive/40 bg-destructive/5 text-destructive"
                  : "border-(--persona-accent)/20 bg-background/70 text-muted-foreground",
              )}
            >
              {t(`hints.${kind}.${hint}` as never)}
            </span>
          ))}
        </div>

        {errorMessage ? (
          <div className="px-3.5 pb-3">
            <FormMessage message={errorMessage} className="animate-in fade-in-0 slide-in-from-top-1 duration-200" />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-(--persona-accent)/15 bg-background/60 px-3.5 py-2">
          <p id={`${panelId}-hint`} className="mr-auto flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheckIcon aria-hidden="true" className="size-3 shrink-0" />
            <span className="text-pretty">{t("disclosure")}</span>
          </p>
          <span aria-live="polite" className="text-[11px] text-muted-foreground tabular-nums">
            {ready
              ? t("count", { count, max: describe.limits.descriptionMax })
              : t("remaining", { count: remaining })}
          </span>
          <Button
            type="button"
            size="sm"
            className="h-7 rounded-md pr-1.5"
            disabled={describe.isPending || !ready}
            aria-busy={describe.isPending}
            onClick={describe.generate}
          >
            {describe.isPending ? <Spinner data-icon="inline-start" /> : <SparklesIcon data-icon="inline-start" />}
            {describe.isPending ? t("pending") : t("generate")}
            <KbdGroup className="ml-1 max-sm:hidden">
              <Kbd className="h-4 min-w-4 bg-primary-foreground/15 px-1 text-[10px] text-primary-foreground">Ctrl</Kbd>
              <Kbd className="h-4 min-w-4 bg-primary-foreground/15 px-1 text-[10px] text-primary-foreground">↵</Kbd>
            </KbdGroup>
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
        "mb-4 flex items-start gap-2.5 rounded-lg border border-(--persona-accent)/25 bg-(--persona-accent)/5 px-3 py-2.5 text-xs animate-in fade-in-0 duration-200",
      )}
    >
      <AgentAvatar agent={agent} size="sm" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-medium">{t("result", { name: agent.name })}</p>
        {describe.unknownFields.length > 0 ? (
          <p className="text-pretty text-muted-foreground">
            {t("notFound", { fields: describe.unknownFields.map(fieldLabel).join(", ") })}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={t("dismiss")}
        onClick={describe.dismissResult}
        className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <XIcon aria-hidden="true" className="size-3" />
      </button>
    </div>
  )
}
