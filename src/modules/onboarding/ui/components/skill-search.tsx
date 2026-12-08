"use client"

import { useRef } from "react"
import { PlusIcon, SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import { useSkillSearch } from "@/modules/onboarding/hooks/use-skill-search"
import { PROFILE_LIMITS, SKILL_SUGGESTION_LIMITS } from "@/modules/professional-profile/constants/profile"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"

type SkillSearchProps = Pick<ConfirmProfile, "form" | "skills" | "addSkill"> & {
  assist: ProfileAssistState
  disabled: boolean
}

const SUGGESTION_CLASS = cn(PROPERTY_PILL_CLASS, "border-dashed bg-transparent text-foreground/80 hover:border-solid")

export function SkillSearch({ form, skills, addSkill, assist, disabled }: SkillSearchProps) {
  const t = useTranslations("onboarding.profile.skills")
  const issueMessage = useProfileIssueMessage()
  const inputRef = useRef<HTMLInputElement>(null)
  const selected = (useWatch({ control: form.control, name: "skills" }) ?? []).map((skill) => skill.name)
  const roles = (useWatch({ control: form.control, name: "experiences" }) ?? []).map((role) => role.title ?? "")
  const search = useSkillSearch({ open: true, selected, roles, assist })
  const errors = form.formState.errors.skills
  const firstIssue = Array.isArray(errors) ? errors.find(Boolean)?.name?.message : errors?.message
  const full = skills.fields.length >= PROFILE_LIMITS.skills
  const hasSuggestions = search.local.length > 0 || search.aiSkills.length > 0 || search.canCreate

  const add = (name: string, origin: "manual" | "ai_assisted") => {
    if (addSkill(name, origin) === "added") search.setQuery("")
    inputRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "Enter" || event.key === ",") && search.trimmed !== "") {
      event.preventDefault()
      const exact = [...search.local, ...search.aiSkills].find(
        (skill) => skill.toLocaleLowerCase() === search.trimmed.toLocaleLowerCase(),
      )
      add(exact ?? search.trimmed, exact && search.aiSkills.includes(exact) ? "ai_assisted" : "manual")
      return
    }
    if (event.key === "Enter") event.preventDefault()
    if (event.key === "Backspace" && search.query === "" && skills.fields.length > 0) {
      skills.remove(skills.fields.length - 1)
    }
  }

  return (
    <FieldSet data-invalid={!!firstIssue}>
      <FieldLegend>{t("legend")}</FieldLegend>
      <FieldDescription id="profile-skills-hint">{t("hint")}</FieldDescription>

      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex min-h-24 cursor-text flex-wrap content-start items-center gap-1.5 rounded-md border border-input bg-transparent p-2 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
          firstIssue && "border-destructive",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        {skills.fields.map((skill, index) => (
          <span
            key={skill.fieldKey}
            className={cn(PROPERTY_PILL_CLASS, "bg-muted pr-1 animate-in fade-in-0 zoom-in-95 duration-150")}
          >
            {skill.origin === "ai_assisted" ? <SparklesIcon aria-hidden="true" className="text-brand" /> : null}
            <span>{skill.name}</span>
            <button
              type="button"
              aria-label={t("remove", { name: skill.name })}
              disabled={disabled}
              onClick={(event) => {
                event.stopPropagation()
                skills.remove(index)
              }}
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <XIcon aria-hidden="true" className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          aria-label={t("inputLabel")}
          aria-describedby="profile-skills-hint profile-skills-status"
          value={search.query}
          maxLength={SKILL_SUGGESTION_LIMITS.queryMax}
          placeholder={skills.fields.length === 0 ? t("placeholder") : t("placeholderMore")}
          autoComplete="off"
          disabled={disabled || full}
          onChange={(event) => search.setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-7 min-w-44 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>

      {hasSuggestions || search.aiLoading ? (
        <div className="flex flex-col gap-2">
          {search.trimmed !== "" && (search.canCreate || search.local.length > 0) ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {search.canCreate ? (
                <button type="button" className={SUGGESTION_CLASS} onClick={() => add(search.trimmed, "manual")}>
                  <PlusIcon aria-hidden="true" />
                  <span>{t("create", { name: search.trimmed })}</span>
                </button>
              ) : null}
              {search.local.map((skill) => (
                <button key={skill} type="button" className={SUGGESTION_CLASS} onClick={() => add(skill, "manual")}>
                  <PlusIcon aria-hidden="true" />
                  <span>{skill}</span>
                </button>
              ))}
            </div>
          ) : null}
          {search.aiSkills.length > 0 || search.aiLoading ? (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <SparklesIcon aria-hidden="true" className="size-3 text-brand" />
                {search.aiFromRoles ? t("aiForRoles") : t("aiForQuery")}
                {search.aiLoading ? <Spinner className="size-3" /> : null}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {search.aiSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    className={SUGGESTION_CLASS}
                    onClick={() => add(skill, "ai_assisted")}
                  >
                    <PlusIcon aria-hidden="true" />
                    <span>{skill}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <p id="profile-skills-status" aria-live="polite" className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          {assist === "available"
            ? search.aiError
              ? t(`aiErrors.${search.aiError}`)
              : t("aiNote")
            : t(`aiUnavailable.${assist}`)}
        </span>
        <span className="tabular-nums">{t("count", { count: skills.fields.length, max: PROFILE_LIMITS.skills })}</span>
      </p>
      <FieldError errors={[firstIssue ? { message: issueMessage(firstIssue) } : undefined]} />
    </FieldSet>
  )
}
