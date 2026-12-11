"use client"

import { useEffect, useRef } from "react"
import { ArrowLeftIcon, BriefcaseBusinessIcon, HardDriveIcon, PlusIcon } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { CAREER_OBJECTIVES_LIMITS, TARGET_EMPLOYMENT_TYPES } from "@/modules/targeting/constants/objectives"
import { foldTerm } from "@/modules/targeting/validators/term-text"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import {
  addTerm,
  canAddRole,
  issueAt,
  issueWithin,
  toggleEmployment,
  type DraftRole,
} from "@/modules/onboarding/hooks/career-objectives-draft"
import { useCareerObjectives } from "@/modules/onboarding/hooks/use-career-objectives"
import { useObjectivesAssist } from "@/modules/onboarding/hooks/use-objectives-assist"
import { useRoleEditor } from "@/modules/onboarding/hooks/use-role-editor"
import {
  CareerObjectivesAssistButton,
  CareerObjectivesAssistPanel,
} from "@/modules/onboarding/ui/components/career-objectives-assist"
import {
  ChoiceChip,
  SuggestionChips,
  TermField,
  useIssueText,
} from "@/modules/onboarding/ui/components/career-objectives-fields"
import { formatList } from "@/modules/onboarding/ui/components/career-objectives-format"
import { CareerExclusionsField } from "@/modules/onboarding/ui/components/career-exclusions-field"
import { CareerPaySection } from "@/modules/onboarding/ui/components/career-pay-section"
import { CareerRoleDialog } from "@/modules/onboarding/ui/components/career-role-dialog"
import { EMPLOYMENT_ICONS } from "@/modules/onboarding/ui/components/career-objectives-icons"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { ProfileEntryList, type ProfileEntryRow } from "@/modules/onboarding/ui/components/profile-entry-list"
import { SkillIcon } from "@/modules/onboarding/ui/components/skill-icon"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type CareerObjectivesStageProps = Pick<OnboardingOverview, "careerObjectives" | "persona"> & {
  onCancel?: () => void
  onConfirmed?: () => void
}

const LIMITS = CAREER_OBJECTIVES_LIMITS

function notIn(values: readonly string[]) {
  const taken = new Set(values.map(foldTerm))
  return (value: string) => !taken.has(foldTerm(value))
}

function moved<T>(list: readonly T[], from: number, to: number) {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function CareerObjectivesStage({ careerObjectives, persona, onCancel, onConfirmed }: CareerObjectivesStageProps) {
  const t = useTranslations("onboarding")
  const tc = useTranslations("onboarding.careerObjectives")
  const format = useFormatter()
  const locale = useLocale()
  const issueText = useIssueText()
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useCareerObjectives({ stage: careerObjectives, onConfirmed })
  const { values, update, issues, isPending, formError, current } = controller
  const assist = useObjectivesAssist()
  const roleEditor = useRoleEditor({
    roles: values.roles,
    onSave: (role, index) =>
      update((previous) => ({
        ...previous,
        roles:
          index === null ? [...previous.roles, role] : previous.roles.map((item, position) => (position === index ? role : item)),
      })),
  })
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const suggestions = careerObjectives.suggestions
  const aiSuggestion = assist.suggestion
  const rolesIssue = issueAt(issues, "roles")
  const employmentIssue = issueWithin(issues, "employmentTypes")
  const issueCount = Object.keys(issues).length
  const fullRoles = !canAddRole(values)
  const skillIcon = (skill: string) => <SkillIcon name={skill} />

  const roleRows: ProfileEntryRow[] = values.roles.map((role: DraftRole, index) => {
    const rowIssue = issueWithin(issues, `roles.${index}`)
    return {
      key: role.id,
      title: role.title.trim() || tc("roles.untitled", { number: index + 1 }),
      meta: [
        role.seniority.length > 0
          ? formatList(locale, role.seniority.map((level) => tc(`seniority.${level}`)), "disjunction")
          : tc("roles.noSeniority"),
        tc(`priorities.${role.priority}`),
        role.alternativeTitles.length > 0 ? tc("roles.alsoMatches", { count: role.alternativeTitles.length }) : null,
      ]
        .filter(Boolean)
        .join(" · "),
      origin: undefined,
      issue: rowIssue ? (issueText(rowIssue, LIMITS.roleTitle) ?? null) : null,
    }
  })

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  useEffect(() => {
    if (formError !== "invalid_input") return
    containerRef.current
      ?.querySelector<HTMLElement>("[data-invalid=true], [aria-invalid=true]")
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [formError, issues])

  const errorMessage =
    formError === "invalid_input"
      ? tc("errors.invalid_input", { count: issueCount })
      : formError
        ? tc(`errors.${formError}`)
        : null

  return (
    <div
      ref={containerRef}
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" onClick={onCancel}>
            <ArrowLeftIcon data-icon="inline-start" />
            {tc("back")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={`${t("shell.stepNumber", { number: "07" })} · ${t("stages.career_objectives")}`}
          title={current ? tc("editTitle") : tc("title")}
          description={tc("description", { name: agentName })}
        />
      </div>

      <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-3 text-sm">
        <HardDriveIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        {controller.restoredAt ? (
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span>
              {tc("draftRestored", {
                date: format.dateTime(controller.restoredAt, { dateStyle: "medium", timeStyle: "short" }),
              })}
            </span>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-sm"
              disabled={isPending}
              onClick={controller.discardDraft}
            >
              {tc("discardDraft")}
            </Button>
          </div>
        ) : (
          <span className="text-muted-foreground">{tc("autosave")}</span>
        )}
      </div>

      <DndProvider backend={HTML5Backend}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            controller.confirm()
          }}
          className="flex flex-col gap-10"
        >
          <FormMessage message={errorMessage} />
          <FieldGroup className="gap-10">
            <FieldSet data-invalid={rolesIssue !== null} className="min-w-0">
              <FieldLegend>{tc("roles.title")}</FieldLegend>
              <FieldDescription>{tc("roles.description")}</FieldDescription>
              <ProfileEntryList
                rows={roleRows}
                dragType="career-role"
                icon={<BriefcaseBusinessIcon aria-hidden="true" />}
                emptyText={tc("roles.empty")}
                disabled={isPending}
                onOpen={roleEditor.openEdit}
                onRemove={(index) =>
                  update((previous) => ({ ...previous, roles: previous.roles.filter((_, position) => position !== index) }))
                }
                onMove={(from, to) => update((previous) => ({ ...previous, roles: moved(previous.roles, from, to) }))}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-md"
                  disabled={isPending || fullRoles}
                  onClick={() => roleEditor.openNew()}
                >
                  <PlusIcon data-icon="inline-start" />
                  {fullRoles ? tc("roles.limit", { max: LIMITS.roles }) : tc("roles.add")}
                </Button>
                <CareerObjectivesAssistButton
                  assist={careerObjectives.assist}
                  controller={assist}
                  values={values}
                  disabled={isPending}
                  full={fullRoles}
                />
              </div>
              <CareerObjectivesAssistPanel
                assist={careerObjectives.assist}
                controller={assist}
                values={values}
                disabled={isPending}
                full={fullRoles}
                onReview={(role) =>
                  roleEditor.openNew({
                    title: role.title,
                    alternativeTitles: [...role.alternativeTitles],
                    seniority: [...role.seniority],
                  })
                }
              />
              <SuggestionChips
                label={tc("roles.fromProfile")}
                suggestions={fullRoles ? [] : suggestions.titles.filter(notIn(values.roles.map((role) => role.title)))}
                disabled={isPending}
                addLabel={(title) => tc("roles.addSuggestion", { title })}
                onPick={(title) => roleEditor.openNew({ title })}
              />
              <FieldError errors={[rolesIssue ? { message: issueText(rolesIssue, LIMITS.roles) } : undefined]} />
            </FieldSet>

            <FieldSet data-invalid={employmentIssue !== null} className="min-w-0">
              <FieldLegend>{tc("contract.title")}</FieldLegend>
              <FieldDescription>{tc("contract.description")}</FieldDescription>
              <div role="group" aria-label={tc("contract.title")} className="flex flex-wrap gap-1.5">
                {TARGET_EMPLOYMENT_TYPES.map((type) => {
                  const Icon = EMPLOYMENT_ICONS[type]
                  return (
                    <ChoiceChip
                      key={type}
                      pressed={values.employmentTypes.includes(type)}
                      disabled={isPending}
                      icon={<Icon aria-hidden="true" />}
                      onClick={() =>
                        update((previous) => ({ ...previous, employmentTypes: toggleEmployment(previous.employmentTypes, type) }))
                      }
                    >
                      {tc(`employment.${type}`)}
                    </ChoiceChip>
                  )
                })}
              </div>
              <FieldError errors={[employmentIssue ? { message: issueText(employmentIssue) } : undefined]} />
            </FieldSet>

            <FieldSet className="min-w-0">
              <FieldLegend>{tc("pay.title")}</FieldLegend>
              <FieldDescription>{tc("pay.description")}</FieldDescription>
              <CareerPaySection
                enabled={values.compensationEnabled}
                compensation={values.compensation}
                currencies={careerObjectives.currencies}
                issues={issues}
                disabled={isPending}
                onSave={(compensation) =>
                  update((previous) => ({ ...previous, compensationEnabled: true, compensation }))
                }
                onRemove={() => update((previous) => ({ ...previous, compensationEnabled: false }))}
              />
            </FieldSet>

            <FieldSet className="min-w-0">
              <FieldLegend>{tc("focus.title")}</FieldLegend>
              <FieldDescription>{tc("focus.description")}</FieldDescription>
              <FieldGroup className="gap-6">
                <TermField
                  id="career-industries"
                  label={tc("focus.industriesLabel")}
                  hint={tc("focus.industriesHint")}
                  placeholder={tc("focus.industriesPlaceholder")}
                  value={values.industries}
                  max={LIMITS.industries}
                  issue={issueWithin(issues, "industries")}
                  onChange={(industries) => update((previous) => ({ ...previous, industries }))}
                >
                  <SuggestionChips
                    label={tc("assist.industries")}
                    source="ai"
                    suggestions={
                      values.industries.length < LIMITS.industries
                        ? (aiSuggestion?.industries ?? []).filter(notIn([...values.industries, ...values.exclusions.industries]))
                        : []
                    }
                    disabled={isPending}
                    addLabel={(industry) => tc("focus.addIndustry", { industry })}
                    onPick={(industry) =>
                      update((previous) => ({ ...previous, industries: addTerm(previous.industries, industry, LIMITS.industries) }))
                    }
                  />
                </TermField>
                <TermField
                  id="career-skills"
                  label={tc("focus.skillsLabel")}
                  hint={tc("focus.skillsHint")}
                  placeholder={tc("focus.skillsPlaceholder")}
                  value={values.skills}
                  max={LIMITS.skills}
                  issue={issueWithin(issues, "skills")}
                  renderIcon={skillIcon}
                  onChange={(skills) => update((previous) => ({ ...previous, skills }))}
                >
                  <SuggestionChips
                    label={tc("assist.skills")}
                    source="ai"
                    suggestions={values.skills.length < LIMITS.skills ? (aiSuggestion?.skills ?? []).filter(notIn(values.skills)) : []}
                    disabled={isPending}
                    renderIcon={skillIcon}
                    addLabel={(skill) => tc("focus.addSkill", { skill })}
                    onPick={(skill) => update((previous) => ({ ...previous, skills: addTerm(previous.skills, skill, LIMITS.skills) }))}
                  />
                  <SuggestionChips
                    label={tc("focus.fromProfile")}
                    suggestions={
                      values.skills.length < LIMITS.skills
                        ? suggestions.skills.filter(notIn([...values.skills, ...(aiSuggestion?.skills ?? [])]))
                        : []
                    }
                    disabled={isPending}
                    renderIcon={skillIcon}
                    addLabel={(skill) => tc("focus.addSkill", { skill })}
                    onPick={(skill) => update((previous) => ({ ...previous, skills: addTerm(previous.skills, skill, LIMITS.skills) }))}
                  />
                </TermField>
              </FieldGroup>
            </FieldSet>

            <CareerExclusionsField
              exclusions={values.exclusions}
              suggestedOrganizations={suggestions.organizations}
              issues={issues}
              disabled={isPending}
              onChange={(exclusions) => update((previous) => ({ ...previous, exclusions }))}
            />
          </FieldGroup>

          <div className="flex flex-col gap-3 border-t pt-8">
            <p className="text-sm text-pretty text-muted-foreground">
              {tc("summary", {
                roles: values.roles.length,
                contracts: values.employmentTypes.length,
                exclusions:
                  values.exclusions.keywords.length + values.exclusions.organizations.length + values.exclusions.industries.length,
              })}
            </p>
            <p className="text-sm text-pretty text-muted-foreground">{tc("boundaryNote", { name: agentName })}</p>
            <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
              {isPending ? <Spinner data-icon="inline-start" /> : null}
              {isPending ? tc("saving") : current ? tc("saveChanges") : tc("save")}
            </Button>
            {current ? (
              <p className="text-center text-xs text-muted-foreground">
                {tc("savedVersion", {
                  version: current.version,
                  date: format.dateTime(current.confirmedAt, { dateStyle: "medium", timeStyle: "short" }),
                })}
              </p>
            ) : null}
          </div>
        </form>
      </DndProvider>

      <CareerRoleDialog editor={roleEditor} />
    </div>
  )
}
