"use client"

import { CheckIcon, PlusIcon, SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import type { CareerObjectivesIssue } from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS } from "@/modules/targeting/constants/objectives"
import { TagInput } from "@/modules/onboarding/ui/components/tag-input"

export const CHOICE_PILL_CLASS = cn(
  PROPERTY_PILL_CLASS,
  "aria-pressed:border-brand/60 aria-pressed:bg-brand/10 aria-pressed:text-foreground",
)

type ChoiceChipProps = {
  pressed: boolean
  disabled?: boolean
  icon?: React.ReactNode
  onClick: () => void
  children: React.ReactNode
}

export function ChoiceChip({ pressed, disabled, icon, onClick, children }: ChoiceChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(CHOICE_PILL_CLASS, "h-8 px-3", !pressed && "text-muted-foreground")}
    >
      {pressed ? <CheckIcon aria-hidden="true" className="text-brand" /> : icon}
      <span>{children}</span>
    </button>
  )
}

type SuggestionChipsProps = {
  label: string
  suggestions: readonly string[]
  disabled?: boolean
  source?: "profile" | "ai"
  renderIcon?: (value: string) => React.ReactNode
  addLabel: (value: string) => string
  onPick: (value: string) => void
}

export function SuggestionChips({
  label,
  suggestions,
  disabled,
  source = "profile",
  renderIcon,
  addLabel,
  onPick,
}: SuggestionChipsProps) {
  if (suggestions.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {source === "ai" ? <SparklesIcon aria-hidden="true" className="size-3.5 text-brand" /> : null}
        {label}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {suggestions.map((suggestion) => (
          <li key={suggestion} className="animate-in fade-in-0 duration-200">
            <button
              type="button"
              disabled={disabled}
              aria-label={addLabel(suggestion)}
              onClick={() => onPick(suggestion)}
              className={cn(
                PROPERTY_PILL_CLASS,
                "border-dashed bg-transparent hover:border-solid hover:border-brand/50 hover:bg-brand/5",
                source === "ai" && "border-brand/30",
              )}
            >
              <PlusIcon aria-hidden="true" className="text-brand" />
              {renderIcon?.(suggestion)}
              <span>{suggestion}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function useIssueText() {
  const t = useTranslations("onboarding.careerObjectives")
  return (issue: CareerObjectivesIssue | null, max = 0) => (issue ? t(`issues.${issue}`, { max }) : undefined)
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
  renderIcon?: (tag: string) => React.ReactNode
  children?: React.ReactNode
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
  renderIcon,
  children,
  onChange,
}: TermFieldProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const issueText = useIssueText()
  return (
    <Field data-invalid={issue !== null}>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={`${id}-input`}>{label}</FieldLabel>
        <span className="text-xs tabular-nums text-muted-foreground">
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
        renderIcon={renderIcon}
        inputId={`${id}-input`}
      />
      <FieldDescription>{hint}</FieldDescription>
      {children}
      <FieldError errors={[issue ? { message: issueText(issue, max) } : undefined]} />
    </Field>
  )
}
