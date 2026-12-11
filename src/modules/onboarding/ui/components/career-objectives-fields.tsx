"use client"

import { CheckIcon, PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { CareerObjectivesIssue } from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS } from "@/modules/targeting/constants/objectives"
import { TagInput } from "@/modules/onboarding/ui/components/tag-input"

export const CHOICE_CHIP_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium text-muted-foreground transition-[color,background-color,border-color] duration-150 outline-none hover:border-foreground/25 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-pressed:border-brand/60 aria-pressed:bg-brand/10 aria-pressed:text-foreground [&_svg]:size-3.5"

type ChoiceChipProps = {
  pressed: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}

export function ChoiceChip({ pressed, disabled, onClick, children }: ChoiceChipProps) {
  return (
    <button type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick} className={CHOICE_CHIP_CLASS}>
      {pressed ? <CheckIcon aria-hidden="true" className="text-brand" /> : null}
      {children}
    </button>
  )
}

type SuggestionChipsProps = {
  label: string
  suggestions: readonly string[]
  disabled?: boolean
  addLabel: (value: string) => string
  onPick: (value: string) => void
}

export function SuggestionChips({ label, suggestions, disabled, addLabel, onPick }: SuggestionChipsProps) {
  if (suggestions.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <ul className="flex flex-wrap gap-1.5">
        {suggestions.map((suggestion) => (
          <li key={suggestion} className="animate-in fade-in-0 duration-200">
            <button
              type="button"
              disabled={disabled}
              aria-label={addLabel(suggestion)}
              onClick={() => onPick(suggestion)}
              className="inline-flex h-7 max-w-64 items-center gap-1 rounded-full border border-dashed px-2.5 text-xs text-foreground/80 transition-colors outline-none hover:border-solid hover:border-brand/50 hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50 [&_svg]:size-3 [&_svg]:shrink-0"
            >
              <PlusIcon aria-hidden="true" className="text-brand" />
              <span className="truncate">{suggestion}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

type ObjectiveSectionProps = {
  id: string
  title: string
  description: string
  optional?: boolean
  children: React.ReactNode
}

export function ObjectiveSection({ id, title, description, optional, children }: ObjectiveSectionProps) {
  const t = useTranslations("onboarding.careerObjectives")
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-5 border-t pt-8 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="flex items-baseline gap-2 text-lg font-semibold tracking-[-0.01em]">
          {title}
          {optional ? <span className="text-xs font-normal text-muted-foreground">{t("optional")}</span> : null}
        </h2>
        <p className="max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

export function IssueText({ id, issue, max }: { id: string; issue: CareerObjectivesIssue | null; max?: number }) {
  const t = useTranslations("onboarding.careerObjectives")
  if (issue === null) return null
  return (
    <p id={id} className="text-xs text-destructive">
      {t(`issues.${issue}`, { max: max ?? 0 })}
    </p>
  )
}

type TermFieldProps = {
  id: string
  label: string
  hint: string
  placeholder: string
  value: readonly string[]
  max: number
  maxLength?: number
  issue: CareerObjectivesIssue | null
  onChange: (value: string[]) => void
}

export function TermField({
  id,
  label,
  hint,
  placeholder,
  value,
  max,
  maxLength = CAREER_OBJECTIVES_LIMITS.term,
  issue,
  onChange,
}: TermFieldProps) {
  const t = useTranslations("onboarding.careerObjectives")
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <p id={`${id}-label`} className="text-sm font-medium">
          {label}
        </p>
        <span className={cn("text-xs tabular-nums text-muted-foreground", value.length >= max && "text-foreground")}>
          {value.length}/{max}
        </span>
      </div>
      <TagInput
        value={value}
        onChange={onChange}
        max={max}
        maxLength={maxLength}
        placeholder={placeholder}
        label={label}
        removeLabel={(tag) => t("removeTerm", { term: tag })}
        invalid={issue !== null}
      />
      <p className="text-xs text-pretty text-muted-foreground">{hint}</p>
      <IssueText id={`${id}-issue`} issue={issue} max={max} />
    </div>
  )
}
