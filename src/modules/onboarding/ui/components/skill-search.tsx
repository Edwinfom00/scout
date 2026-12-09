"use client"

import { useId, useRef, useState } from "react"
import { SparklesIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import { useSkillSearch, type SkillOption } from "@/modules/onboarding/hooks/use-skill-search"
import { PROFILE_LIMITS, SKILL_SUGGESTION_LIMITS } from "@/modules/professional-profile/constants/profile"
import { ProfileSkillSuggestions } from "@/modules/onboarding/ui/components/profile-skill-suggestions"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"
import { SkillIcon } from "@/modules/onboarding/ui/components/skill-icon"
import { SkillOptionList, type SkillListItem } from "@/modules/onboarding/ui/components/skill-option-list"

type SkillSearchProps = Pick<ConfirmProfile, "form" | "skills" | "addSkill"> & {
  assist: ProfileAssistState
  disabled: boolean
}

export function SkillSearch({ form, skills, addSkill, assist, disabled }: SkillSearchProps) {
  const t = useTranslations("onboarding.profile.skills")
  const issueMessage = useProfileIssueMessage()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  const selected = (useWatch({ control: form.control, name: "skills" }) ?? []).map((skill) => skill.name)
  const headline = useWatch({ control: form.control, name: "headline" }) ?? ""
  const experiences = useWatch({ control: form.control, name: "experiences" }) ?? []
  const education = useWatch({ control: form.control, name: "education" }) ?? []
  const search = useSkillSearch({
    selected,
    assist,
    context: {
      headline,
      roles: experiences.map((role) => ({ title: role.title ?? "", summary: role.summary ?? "" })),
      education: education.map((entry) => ({
        qualification: entry.qualification ?? "",
        fieldOfStudy: entry.fieldOfStudy ?? "",
      })),
    },
  })

  const errors = form.formState.errors.skills
  const itemIssue = Array.isArray(errors) ? errors.find(Boolean)?.name?.message : undefined
  const firstIssue = itemIssue ?? errors?.message ?? errors?.root?.message
  const full = skills.fields.length >= PROFILE_LIMITS.skills

  const items: SkillListItem[] = [
    ...(search.canCreate ? [{ type: "create" as const, name: search.trimmed }] : []),
    ...search.queryOptions.map((option) => ({ type: "option" as const, option })),
  ]
  const listOpen = open && search.trimmed !== "" && (items.length > 0 || search.queryLoading)
  const activeIndex = active < items.length ? active : -1

  const changeQuery = (value: string) => {
    search.setQuery(value)
    setActive(-1)
    setOpen(true)
  }

  const add = (name: string, origin: "manual" | "ai_assisted") => {
    const result = addSkill(name, origin)
    if (result === "added") {
      setLastAdded(name)
      search.setQuery("")
      setActive(-1)
    }
    return result
  }

  const addOption = (option: SkillOption) => add(option.name, option.source === "ai" ? "ai_assisted" : "manual")

  const pick = (item: SkillListItem) => {
    if (item.type === "create") add(item.name, "manual")
    else addOption(item.option)
    inputRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (items.length === 0) return
      event.preventDefault()
      setOpen(true)
      const last = items.length - 1
      setActive((current) =>
        event.key === "ArrowDown" ? (current >= last ? 0 : current + 1) : current <= 0 ? last : current - 1,
      )
      return
    }
    if (event.key === "Escape" && listOpen) {
      event.preventDefault()
      setOpen(false)
      setActive(-1)
      return
    }
    if ((event.key === "Enter" || event.key === ",") && search.trimmed !== "") {
      event.preventDefault()
      const chosen = activeIndex >= 0 ? items[activeIndex] : undefined
      if (chosen) {
        pick(chosen)
        return
      }
      const exact = search.queryOptions.find((option) => option.name.toLocaleLowerCase() === search.trimmed.toLocaleLowerCase())
      if (exact) addOption(exact)
      else add(search.trimmed, "manual")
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

      <div className="relative">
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
              <SkillIcon name={skill.name} />
              <span>{skill.name}</span>
              {skill.origin === "ai_assisted" ? (
                <SparklesIcon aria-label={t("aiAdded")} className="size-3! text-brand" />
              ) : null}
              <button
                type="button"
                aria-label={t("remove", { name: skill.name })}
                disabled={disabled}
                onClick={(event) => {
                  event.stopPropagation()
                  skills.remove(index)
                  inputRef.current?.focus()
                }}
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <XIcon aria-hidden="true" className="size-3" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            id="profile-skills-input"
            role="combobox"
            aria-label={t("inputLabel")}
            aria-describedby="profile-skills-hint profile-skills-status"
            aria-expanded={listOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={listOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
            value={search.query}
            maxLength={SKILL_SUGGESTION_LIMITS.queryMax}
            placeholder={full ? t("full") : skills.fields.length === 0 ? t("placeholder") : t("placeholderMore")}
            autoComplete="off"
            disabled={disabled || full}
            onChange={(event) => changeQuery(event.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
            className="h-7 min-w-44 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />
        </div>

        <SkillOptionList
          id={listId}
          open={listOpen}
          items={items}
          activeIndex={activeIndex}
          loading={search.queryLoading}
          onHover={setActive}
          onPick={pick}
        />
      </div>

      <ProfileSkillSuggestions
        assist={assist}
        options={search.profileOptions}
        loading={search.profileLoading}
        hasContext={search.hasContext}
        disabled={disabled || full}
        onAdd={(option) => addOption(option)}
        onAddMany={(options) => {
          for (const option of options) if (addOption(option) === "full") break
        }}
        onRefresh={search.refreshProfile}
      />

      <p
        id="profile-skills-status"
        aria-live="polite"
        className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground"
      >
        <span>
          {assist !== "available"
            ? t(`aiUnavailable.${assist}`)
            : search.queryError && search.queryError !== "nothing_found"
              ? t(`aiErrors.${search.queryError}`)
              : search.profileError && search.profileError !== "nothing_found"
                ? t(`aiErrors.${search.profileError}`)
                : t("aiNote")}
        </span>
        <span className="tabular-nums">
          <span className="sr-only">{lastAdded ? t("added", { name: lastAdded }) : ""}</span>
          {t("count", { count: skills.fields.length, max: PROFILE_LIMITS.skills })}
        </span>
      </p>
      <FieldError errors={[firstIssue ? { message: issueMessage(firstIssue, itemIssue ? "skill.name" : "sections.skills") } : undefined]} />
    </FieldSet>
  )
}
