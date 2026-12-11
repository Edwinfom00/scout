"use client"

import { useState } from "react"
import { Building2Icon, FactoryIcon, PlusIcon, TextCursorInputIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import type { CareerObjectivesIssues } from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS } from "@/modules/targeting/constants/objectives"
import { cleanTerm, foldTerm } from "@/modules/targeting/validators/term-text"
import { addTerm, issueWithin, type CareerObjectivesDraftValues } from "@/modules/onboarding/hooks/career-objectives-draft"
import { useIssueText } from "@/modules/onboarding/ui/components/career-objectives-fields"

type ExclusionKind = keyof CareerObjectivesDraftValues["exclusions"]

const KINDS: readonly ExclusionKind[] = ["keywords", "organizations", "industries"]

const KIND_ICONS: Record<ExclusionKind, typeof Building2Icon> = {
  keywords: TextCursorInputIcon,
  organizations: Building2Icon,
  industries: FactoryIcon,
}

const KIND_LIMITS: Record<ExclusionKind, { max: number; length: number }> = {
  keywords: { max: CAREER_OBJECTIVES_LIMITS.excludedKeywords, length: CAREER_OBJECTIVES_LIMITS.term },
  organizations: { max: CAREER_OBJECTIVES_LIMITS.excludedOrganizations, length: CAREER_OBJECTIVES_LIMITS.organization },
  industries: { max: CAREER_OBJECTIVES_LIMITS.excludedIndustries, length: CAREER_OBJECTIVES_LIMITS.term },
}

type CareerExclusionsFieldProps = {
  exclusions: CareerObjectivesDraftValues["exclusions"]
  suggestedOrganizations: readonly string[]
  issues: CareerObjectivesIssues
  disabled: boolean
  onChange: (exclusions: CareerObjectivesDraftValues["exclusions"]) => void
}

export function CareerExclusionsField({
  exclusions,
  suggestedOrganizations,
  issues,
  disabled,
  onChange,
}: CareerExclusionsFieldProps) {
  const t = useTranslations("onboarding.careerObjectives.exclusions")
  const tc = useTranslations("onboarding.careerObjectives")
  const issueText = useIssueText()
  const [kind, setKind] = useState<ExclusionKind>("keywords")
  const [draft, setDraft] = useState("")
  const limits = KIND_LIMITS[kind]
  const full = exclusions[kind].length >= limits.max
  const issue = issueWithin(issues, "exclusions")
  const total = KINDS.reduce((sum, key) => sum + exclusions[key].length, 0)
  const employerSuggestions = suggestedOrganizations.filter(
    (name) => !exclusions.organizations.some((value) => foldTerm(value) === foldTerm(name)),
  )

  const add = (target: ExclusionKind, text: string) => {
    const terms = text
      .split(/[,;\n]/u)
      .map((part) => cleanTerm(part).slice(0, KIND_LIMITS[target].length))
      .filter(Boolean)
    if (terms.length === 0) return
    onChange({
      ...exclusions,
      [target]: terms.reduce((list, term) => addTerm(list, term, KIND_LIMITS[target].max), [...exclusions[target]]),
    })
  }

  const commit = () => {
    add(kind, draft)
    setDraft("")
  }

  const remove = (target: ExclusionKind, term: string) =>
    onChange({ ...exclusions, [target]: exclusions[target].filter((value) => value !== term) })

  return (
    <FieldSet data-invalid={issue !== null} className="min-w-0">
      <FieldLegend>{t("title")}</FieldLegend>
      <FieldDescription>{t("description")}</FieldDescription>

      <div
        className={cn(
          "flex flex-col overflow-hidden rounded-md border border-input transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
          issue && "border-destructive",
        )}
      >
        <div className="flex items-center gap-1 border-b px-1.5 py-1.5">
          <div role="radiogroup" aria-label={t("kindLabel")} className="flex flex-wrap gap-0.5">
            {KINDS.map((option) => {
              const Icon = KIND_ICONS[option]
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={kind === option}
                  disabled={disabled}
                  onClick={() => setKind(option)}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3.5",
                    kind === option && "bg-muted text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" />
                  {t(`kinds.${option}`)}
                  <span className="font-mono text-[10px] tabular-nums opacity-70">{exclusions[option].length}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex items-center gap-2 px-2.5 py-1.5">
          <input
            value={draft}
            disabled={disabled || full}
            aria-label={t(`placeholders.${kind}`)}
            placeholder={full ? t("full", { max: limits.max }) : t(`placeholders.${kind}`)}
            maxLength={limits.length * 4}
            className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault()
                commit()
              }
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 rounded-md px-2 text-xs"
            disabled={disabled || full || cleanTerm(draft) === ""}
            onClick={commit}
          >
            <PlusIcon data-icon="inline-start" />
            {t("add")}
          </Button>
        </div>
      </div>
      <FieldDescription>{t(`hints.${kind}`)}</FieldDescription>

      {employerSuggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{t("currentEmployer")}</span>
          {employerSuggestions.map((name) => (
            <button
              key={name}
              type="button"
              disabled={disabled}
              aria-label={t("addOrganization", { name })}
              onClick={() => add("organizations", name)}
              className={cn(PROPERTY_PILL_CLASS, "border-dashed bg-transparent hover:border-solid hover:border-destructive/40")}
            >
              <PlusIcon aria-hidden="true" className="text-muted-foreground" />
              <Building2Icon aria-hidden="true" />
              <span>{name}</span>
            </button>
          ))}
        </div>
      ) : null}

      {total > 0 ? (
        <ul aria-label={t("listLabel")} className="flex flex-wrap gap-1.5">
          {KINDS.flatMap((target) =>
            exclusions[target].map((term, index) => {
              const Icon = KIND_ICONS[target]
              const termIssue = issues[`exclusions.${target}.${index}`] ?? null
              return (
                <li
                  key={`${target}-${term}`}
                  data-invalid={termIssue !== null}
                  title={termIssue ? issueText(termIssue) : t(`kinds.${target}`)}
                  className={cn(
                    PROPERTY_PILL_CLASS,
                    "border-destructive/25 bg-destructive/5 pr-1 animate-in fade-in-0 zoom-in-95 duration-150",
                  )}
                >
                  <Icon aria-hidden="true" className="text-destructive/80" />
                  <span>{term}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={tc("removeTerm", { term })}
                    onClick={() => remove(target, term)}
                    className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <XIcon aria-hidden="true" className="size-3" />
                  </button>
                </li>
              )
            }),
          )}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{t("empty")}</p>
      )}
      <FieldError errors={[issue ? { message: issueText(issue, limits.max) } : undefined]} />
    </FieldSet>
  )
}
