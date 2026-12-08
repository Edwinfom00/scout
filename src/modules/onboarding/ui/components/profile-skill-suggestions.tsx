"use client"

import { useState } from "react"
import { BookmarkCheckIcon, PlusIcon, RefreshCwIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { SkillOption } from "@/modules/onboarding/hooks/use-skill-search"
import { SkillIcon } from "@/modules/onboarding/ui/components/skill-icon"

type ProfileSkillSuggestionsProps = {
  assist: ProfileAssistState
  options: readonly SkillOption[]
  loading: boolean
  hasContext: boolean
  disabled: boolean
  onAdd: (option: SkillOption) => void
  onAddMany: (options: readonly SkillOption[]) => void
  onRefresh: () => void
}

const SUGGESTION_CLASS = cn(
  PROPERTY_PILL_CLASS,
  "border-dashed bg-transparent text-foreground/80 hover:border-solid hover:text-foreground animate-in fade-in-0 duration-200",
)

const SKELETON_WIDTHS = ["w-20", "w-28", "w-24", "w-16", "w-32", "w-24"]

type GroupProps = {
  title: string
  options: readonly SkillOption[]
  disabled: boolean
  action?: React.ReactNode
  onAdd: (option: SkillOption) => void
  onFocusReason: (option: SkillOption | null) => void
}

function SuggestionGroup({ title, options, disabled, action, onAdd, onFocusReason }: GroupProps) {
  if (options.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        {action}
      </div>
      <ul className="flex flex-wrap items-center gap-1.5">
        {options.map((option) => (
          <li key={option.name}>
            <button
              type="button"
              disabled={disabled}
              className={SUGGESTION_CLASS}
              onClick={() => onAdd(option)}
              onMouseEnter={() => onFocusReason(option)}
              onMouseLeave={() => onFocusReason(null)}
              onFocus={() => onFocusReason(option)}
              onBlur={() => onFocusReason(null)}
            >
              <SkillIcon
                name={option.name}
                kind={option.kind}
                fallback={
                  option.basis === "stated" ? (
                    <BookmarkCheckIcon aria-hidden="true" className="text-brand" />
                  ) : (
                    <PlusIcon aria-hidden="true" />
                  )
                }
              />
              <span>{option.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ProfileSkillSuggestions({
  assist,
  options,
  loading,
  hasContext,
  disabled,
  onAdd,
  onAddMany,
  onRefresh,
}: ProfileSkillSuggestionsProps) {
  const t = useTranslations("onboarding.profile.skills.suggested")
  const [focused, setFocused] = useState<SkillOption | null>(null)

  const stated = options.filter((option) => option.basis === "stated")
  const related = options.filter((option) => option.basis === "related" && option.kind === "hard")
  const strengths = options.filter((option) => option.basis === "related" && option.kind === "soft")
  const aiAvailable = assist === "available"

  if (!hasContext) {
    return <p className="text-xs text-muted-foreground">{t("needsContext")}</p>
  }
  if (!loading && options.length === 0) return null

  const reasonText = focused
    ? (focused.reason ?? (focused.basis === "stated" ? t("statedFallback") : t("relatedFallback")))
    : t("reasonHint")

  return (
    <section
      aria-labelledby="profile-skill-suggestions-title"
      aria-busy={loading}
      className="flex flex-col gap-3 rounded-md border bg-muted/20 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="profile-skill-suggestions-title" className="flex items-center gap-1.5 text-sm font-medium">
          <SparklesIcon aria-hidden="true" className="size-3.5 text-brand" />
          {t("title")}
        </h3>
        {aiAvailable ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 rounded-md text-muted-foreground"
            disabled={loading || disabled}
            onClick={onRefresh}
          >
            <RefreshCwIcon data-icon="inline-start" className={cn(loading && "animate-spin")} />
            {t("refresh")}
          </Button>
        ) : null}
      </div>

      <SuggestionGroup
        title={t("stated")}
        options={stated}
        disabled={disabled}
        onAdd={onAdd}
        onFocusReason={setFocused}
        action={
          stated.length > 1 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 rounded-md px-2 text-xs"
              disabled={disabled}
              onClick={() => onAddMany(stated)}
            >
              {t("addAll", { count: stated.length })}
            </Button>
          ) : undefined
        }
      />
      <SuggestionGroup
        title={t("related")}
        options={related}
        disabled={disabled}
        onAdd={onAdd}
        onFocusReason={setFocused}
      />
      <SuggestionGroup
        title={t("strengths")}
        options={strengths}
        disabled={disabled}
        onAdd={onAdd}
        onFocusReason={setFocused}
      />

      {loading ? (
        <div className="flex flex-col gap-1.5" aria-hidden="true">
          <p className="text-xs text-muted-foreground">{t("loading")}</p>
          <div className="flex flex-wrap gap-1.5">
            {SKELETON_WIDTHS.map((width, index) => (
              <Skeleton key={index} className={cn("h-7 rounded-full", width)} />
            ))}
          </div>
        </div>
      ) : null}

      {options.length > 0 ? (
        <p aria-live="polite" className="min-h-4 text-xs text-pretty text-muted-foreground">
          {reasonText}
        </p>
      ) : null}
    </section>
  )
}
