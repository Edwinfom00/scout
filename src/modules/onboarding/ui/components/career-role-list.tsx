"use client"

import { PlusIcon, Trash2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { CareerObjectivesIssues, RolePriority } from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS, ROLE_PRIORITIES, SENIORITY_LEVELS } from "@/modules/targeting/constants/objectives"
import {
  issueAt,
  issueWithin,
  toggleSeniority,
  type DraftRole,
} from "@/modules/onboarding/hooks/career-objectives-draft"
import { ChoiceChip, IssueText } from "@/modules/onboarding/ui/components/career-objectives-fields"
import { TagInput } from "@/modules/onboarding/ui/components/tag-input"

type RoleEditorProps = {
  role: DraftRole
  index: number
  issues: CareerObjectivesIssues
  disabled: boolean
  removable: boolean
  onChange: (change: Partial<DraftRole>) => void
  onRemove: () => void
}

const PRIORITY_DOT: Record<RolePriority, string> = {
  primary: "bg-brand",
  preferred: "bg-brand/55",
  acceptable: "bg-brand/25",
}

function RoleEditor({ role, index, issues, disabled, removable, onChange, onRemove }: RoleEditorProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const prefix = `roles.${index}`
  const titleIssue = issueAt(issues, `${prefix}.title`)
  const seniorityIssue = issueWithin(issues, `${prefix}.seniority`)
  const alternativesIssue = issueWithin(issues, `${prefix}.alternativeTitles`)
  const fieldId = `career-role-${role.id}`
  const label = role.title.trim() || t("roles.untitled", { number: index + 1 })

  return (
    <li className="flex flex-col gap-5 rounded-xl border bg-card p-4 animate-in fade-in-0 slide-in-from-bottom-1 duration-200 sm:p-5">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor={`${fieldId}-title`} className="text-xs font-medium text-muted-foreground">
            {t("roles.titleLabel")}
          </label>
          <Input
            id={`${fieldId}-title`}
            value={role.title}
            disabled={disabled}
            maxLength={CAREER_OBJECTIVES_LIMITS.roleTitle}
            placeholder={t("roles.titlePlaceholder")}
            autoComplete="off"
            aria-invalid={titleIssue !== null}
            aria-describedby={titleIssue ? `${fieldId}-title-issue` : undefined}
            className="h-10 text-base font-medium"
            onChange={(event) => onChange({ title: event.target.value })}
          />
          <IssueText id={`${fieldId}-title-issue`} issue={titleIssue} max={CAREER_OBJECTIVES_LIMITS.roleTitle} />
        </div>
        {removable ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={disabled}
            className="mt-6 text-muted-foreground hover:text-destructive"
            aria-label={t("roles.remove", { title: label })}
            title={t("roles.remove", { title: label })}
            onClick={onRemove}
          >
            <Trash2Icon />
          </Button>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2" aria-describedby={seniorityIssue ? `${fieldId}-seniority-issue` : undefined}>
        <legend className="mb-2 text-xs font-medium text-muted-foreground">{t("roles.seniorityLegend")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {SENIORITY_LEVELS.map((level) => (
            <ChoiceChip
              key={level}
              pressed={role.seniority.includes(level)}
              disabled={disabled}
              onClick={() => onChange({ seniority: toggleSeniority(role.seniority, level) })}
            >
              {t(`seniority.${level}`)}
            </ChoiceChip>
          ))}
        </div>
        <IssueText id={`${fieldId}-seniority-issue`} issue={seniorityIssue} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">{t("roles.alternativesLabel")}</p>
          <TagInput
            value={role.alternativeTitles}
            onChange={(alternativeTitles) => onChange({ alternativeTitles })}
            max={CAREER_OBJECTIVES_LIMITS.alternativeTitles}
            maxLength={CAREER_OBJECTIVES_LIMITS.roleTitle}
            placeholder={t("roles.alternativesPlaceholder")}
            label={t("roles.alternativesAria", { title: label })}
            removeLabel={(tag) => t("removeTerm", { term: tag })}
            invalid={alternativesIssue !== null}
          />
          <IssueText id={`${fieldId}-alternatives-issue`} issue={alternativesIssue} max={CAREER_OBJECTIVES_LIMITS.alternativeTitles} />
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{t("roles.priorityLegend")}</legend>
          <div role="radiogroup" aria-label={t("roles.priorityAria", { title: label })} className="flex rounded-lg border bg-muted/40 p-0.5">
            {ROLE_PRIORITIES.map((priority) => (
              <button
                key={priority}
                type="button"
                role="radio"
                aria-checked={role.priority === priority}
                disabled={disabled}
                onClick={() => onChange({ priority })}
                className={cn(
                  "flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 sm:flex-none",
                  role.priority === priority && "bg-background text-foreground shadow-xs",
                )}
              >
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", PRIORITY_DOT[priority])} />
                {t(`priorities.${priority}`)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </li>
  )
}

type CareerRoleListProps = {
  roles: readonly DraftRole[]
  issues: CareerObjectivesIssues
  disabled: boolean
  onChange: (id: string, change: Partial<DraftRole>) => void
  onRemove: (id: string) => void
  onAdd: () => void
}

export function CareerRoleList({ roles, issues, disabled, onChange, onRemove, onAdd }: CareerRoleListProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const listIssue = issueAt(issues, "roles")
  const full = roles.length >= CAREER_OBJECTIVES_LIMITS.roles

  return (
    <div className="flex flex-col gap-3">
      {roles.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {roles.map((role, index) => (
            <RoleEditor
              key={role.id}
              role={role}
              index={index}
              issues={issues}
              disabled={disabled}
              removable
              onChange={(change) => onChange(role.id, change)}
              onRemove={() => onRemove(role.id)}
            />
          ))}
        </ul>
      ) : (
        <p className={cn("rounded-xl border border-dashed p-5 text-sm text-pretty text-muted-foreground", listIssue && "border-destructive/50")}>
          {t("roles.empty")}
        </p>
      )}
      <IssueText id="career-roles-issue" issue={listIssue} max={CAREER_OBJECTIVES_LIMITS.roles} />
      <Button type="button" variant="outline" className="self-start" disabled={disabled || full} onClick={onAdd}>
        <PlusIcon data-icon="inline-start" />
        {full ? t("roles.limit", { max: CAREER_OBJECTIVES_LIMITS.roles }) : roles.length === 0 ? t("roles.addFirst") : t("roles.add")}
      </Button>
    </div>
  )
}
