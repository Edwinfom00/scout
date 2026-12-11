"use client"

import { useEffect, useRef } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CAREER_OBJECTIVES_LIMITS, TARGET_EMPLOYMENT_TYPES } from "@/modules/targeting/constants/objectives"
import { foldTerm } from "@/modules/targeting/validators/term-text"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { CAREER_OBJECTIVES_SECTION_IDS } from "@/modules/onboarding/constants/career-objectives"
import {
  addTerm,
  canAddRole,
  createRole,
  emptyCompensation,
  hasRoleTitle,
  issueWithin,
  toggleEmployment,
  type CareerObjectivesDraftValues,
  type DraftRole,
} from "@/modules/onboarding/hooks/career-objectives-draft"
import { useCareerObjectives } from "@/modules/onboarding/hooks/use-career-objectives"
import { CareerObjectivesBrief } from "@/modules/onboarding/ui/components/career-objectives-brief"
import {
  ChoiceChip,
  IssueText,
  ObjectiveSection,
  SuggestionChips,
  TermField,
} from "@/modules/onboarding/ui/components/career-objectives-fields"
import { CareerPaySection } from "@/modules/onboarding/ui/components/career-pay-section"
import { CareerRoleList } from "@/modules/onboarding/ui/components/career-role-list"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type CareerObjectivesStageProps = Pick<OnboardingOverview, "careerObjectives" | "persona"> & {
  onCancel?: () => void
  onConfirmed?: () => void
}

const IDS = CAREER_OBJECTIVES_SECTION_IDS
const LIMITS = CAREER_OBJECTIVES_LIMITS

function updateRole(values: CareerObjectivesDraftValues, id: string, change: Partial<DraftRole>) {
  return { ...values, roles: values.roles.map((role) => (role.id === id ? { ...role, ...change } : role)) }
}

function focusRoleTitle(id: string) {
  requestAnimationFrame(() => document.getElementById(`career-role-${id}-title`)?.focus())
}

export function CareerObjectivesStage({ careerObjectives, persona, onCancel, onConfirmed }: CareerObjectivesStageProps) {
  const t = useTranslations("onboarding")
  const tc = useTranslations("onboarding.careerObjectives")
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useCareerObjectives({ stage: careerObjectives, onConfirmed })
  const { values, update, issues, isPending, formError } = controller
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const accentStyle = personaAccentStyle(persona.catalog, persona.current?.accentColorKey)
  const suggestions = careerObjectives.suggestions
  const titleSuggestions = suggestions.titles.filter((title) => !hasRoleTitle(values, title))
  const skillSuggestions = suggestions.skills.filter((skill) => !values.skills.some((value) => foldTerm(value) === foldTerm(skill)))
  const employmentIssue = issueWithin(issues, "employmentTypes")

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  useEffect(() => {
    if (formError !== "invalid_input") return
    const invalid = containerRef.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")
    invalid?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [formError, issues])

  const addRole = (title = "") => {
    if (!canAddRole(values)) return
    const id = crypto.randomUUID()
    update((previous) => ({ ...previous, roles: [...previous.roles, createRole(id, title)] }))
    if (title === "") focusRoleTitle(id)
  }

  const setExclusions = (field: keyof CareerObjectivesDraftValues["exclusions"]) => (next: string[]) =>
    update((previous) => ({ ...previous, exclusions: { ...previous.exclusions, [field]: next } }))

  return (
    <div ref={containerRef} data-wide-stage="" style={accentStyle} className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-10")}>
      <div className="flex max-w-2xl flex-col gap-4">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" onClick={onCancel}>
            <ArrowLeftIcon data-icon="inline-start" />
            {tc("back")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={`${t("shell.stepNumber", { number: "07" })} · ${t("stages.career_objectives")}`}
          title={tc("title")}
          description={tc("description", { name: agentName })}
        />
      </div>

      <div className="flex flex-col gap-10 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:items-start xl:gap-12">
        <div className="flex min-w-0 flex-col gap-10">
          <ObjectiveSection id={IDS.roles} title={tc("roles.title")} description={tc("roles.description")}>
            <SuggestionChips
              label={tc("roles.fromProfile")}
              suggestions={canAddRole(values) ? titleSuggestions : []}
              disabled={isPending}
              addLabel={(title) => tc("roles.addSuggestion", { title })}
              onPick={(title) => addRole(title)}
            />
            <CareerRoleList
              roles={values.roles}
              issues={issues}
              disabled={isPending}
              onAdd={() => addRole()}
              onChange={(id, change) => update((previous) => updateRole(previous, id, change))}
              onRemove={(id) => update((previous) => ({ ...previous, roles: previous.roles.filter((role) => role.id !== id) }))}
            />
          </ObjectiveSection>

          <ObjectiveSection id={IDS.contract} title={tc("contract.title")} description={tc("contract.description")}>
            <div
              role="group"
              aria-labelledby={`${IDS.contract}-title`}
              aria-describedby={employmentIssue ? "career-employment-issue" : undefined}
              data-invalid={employmentIssue !== null}
              className="flex flex-wrap gap-1.5"
            >
              {TARGET_EMPLOYMENT_TYPES.map((type) => (
                <ChoiceChip
                  key={type}
                  pressed={values.employmentTypes.includes(type)}
                  disabled={isPending}
                  onClick={() =>
                    update((previous) => ({ ...previous, employmentTypes: toggleEmployment(previous.employmentTypes, type) }))
                  }
                >
                  {tc(`employment.${type}`)}
                </ChoiceChip>
              ))}
            </div>
            <IssueText id="career-employment-issue" issue={employmentIssue} />
          </ObjectiveSection>

          <ObjectiveSection id={IDS.pay} title={tc("pay.title")} description={tc("pay.description")} optional>
            <CareerPaySection
              enabled={values.compensationEnabled}
              compensation={values.compensation}
              currencies={careerObjectives.currencies}
              issues={issues}
              disabled={isPending}
              onToggle={(enabled) =>
                update((previous) => ({
                  ...previous,
                  compensationEnabled: enabled,
                  compensation:
                    previous.compensation.currency === ""
                      ? emptyCompensation(careerObjectives.currencies.suggested[0] ?? "")
                      : previous.compensation,
                }))
              }
              onChange={(change) => update((previous) => ({ ...previous, compensation: { ...previous.compensation, ...change } }))}
            />
          </ObjectiveSection>

          <ObjectiveSection id={IDS.focus} title={tc("focus.title")} description={tc("focus.description")} optional>
            <TermField
              id="career-industries"
              label={tc("focus.industriesLabel")}
              hint={tc("focus.industriesHint")}
              placeholder={tc("focus.industriesPlaceholder")}
              value={values.industries}
              max={LIMITS.industries}
              issue={issueWithin(issues, "industries")}
              onChange={(industries) => update((previous) => ({ ...previous, industries }))}
            />
            <div className="flex flex-col gap-3">
              <TermField
                id="career-skills"
                label={tc("focus.skillsLabel")}
                hint={tc("focus.skillsHint")}
                placeholder={tc("focus.skillsPlaceholder")}
                value={values.skills}
                max={LIMITS.skills}
                issue={issueWithin(issues, "skills")}
                onChange={(skills) => update((previous) => ({ ...previous, skills }))}
              />
              <SuggestionChips
                label={tc("focus.fromProfile")}
                suggestions={values.skills.length < LIMITS.skills ? skillSuggestions : []}
                disabled={isPending}
                addLabel={(skill) => tc("focus.addSkill", { skill })}
                onPick={(skill) => update((previous) => ({ ...previous, skills: addTerm(previous.skills, skill, LIMITS.skills) }))}
              />
            </div>
          </ObjectiveSection>

          <ObjectiveSection id={IDS.exclusions} title={tc("exclusions.title")} description={tc("exclusions.description")} optional>
            <TermField
              id="career-excluded-keywords"
              label={tc("exclusions.keywordsLabel")}
              hint={tc("exclusions.keywordsHint")}
              placeholder={tc("exclusions.keywordsPlaceholder")}
              value={values.exclusions.keywords}
              max={LIMITS.excludedKeywords}
              issue={issueWithin(issues, "exclusions.keywords")}
              onChange={setExclusions("keywords")}
            />
            <TermField
              id="career-excluded-organizations"
              label={tc("exclusions.organizationsLabel")}
              hint={tc("exclusions.organizationsHint")}
              placeholder={tc("exclusions.organizationsPlaceholder")}
              value={values.exclusions.organizations}
              max={LIMITS.excludedOrganizations}
              maxLength={LIMITS.organization}
              issue={issueWithin(issues, "exclusions.organizations")}
              onChange={setExclusions("organizations")}
            />
            <TermField
              id="career-excluded-industries"
              label={tc("exclusions.industriesLabel")}
              hint={tc("exclusions.industriesHint")}
              placeholder={tc("exclusions.industriesPlaceholder")}
              value={values.exclusions.industries}
              max={LIMITS.excludedIndustries}
              issue={issueWithin(issues, "exclusions.industries")}
              onChange={setExclusions("industries")}
            />
          </ObjectiveSection>
        </div>

        <div className="xl:sticky xl:top-20">
          <CareerObjectivesBrief controller={controller} agentName={agentName} agentImage={persona.current?.avatarImage || null} />
        </div>
      </div>
    </div>
  )
}
