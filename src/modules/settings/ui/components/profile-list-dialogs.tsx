"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { LANGUAGE_LEVELS, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import type { LanguageInput, SkillInput } from "@/modules/professional-profile/validators/profile"
import { sectionIssues } from "@/modules/settings/hooks/profile-values"
import type { ProfileSave, ProfileSaveError } from "@/modules/settings/hooks/use-profile-save"
import {
  FORM_CONTROL_CLASS,
  FormField,
  SettingsFormDialog,
  useIssueText,
} from "@/modules/settings/ui/components/settings-form-dialog"
import { profileAboutSchema, type ProfileAboutValues } from "@/modules/settings/validators/profile-about"
import { normalizeSkill, skillAddOutcome, type SkillAddOutcome } from "@/modules/settings/validators/profile-skills"

type ListDialogProps = {
  open: boolean
  profile: ProfileSave
  onClose: () => void
}

export function AboutDialog({ open, profile, onClose }: ListDialogProps) {
  const t = useTranslations("settings.entries")
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const initial = profile.values()
  const form = useForm<ProfileAboutValues>({
    resolver: zodResolver(profileAboutSchema),
    values: { headline: initial.headline, summary: initial.summary },
    mode: "onTouched",
  })
  const errors = form.formState.errors

  const close = () => {
    setError(null)
    form.reset()
    onClose()
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null)
    const result = await profile.save((current) => ({ ...current, ...values }))
    if (result.ok) {
      onClose()
      return
    }
    setError(result.error)
    for (const field of ["headline", "summary"] as const) {
      const code = result.issues[field]
      if (code) form.setError(field, { type: "server", message: code })
    }
  })

  return (
    <SettingsFormDialog
      open={open}
      title={t("about.title")}
      description={t("about.description")}
      isDirty={form.formState.isDirty}
      isPending={profile.isPending}
      error={error}
      onClose={close}
      onSubmit={onSubmit}
    >
      <FormField id="about-headline" label={t("fields.headline")} error={errors.headline?.message}>
        <Input
          id="about-headline"
          maxLength={PROFILE_LIMITS.headline}
          aria-invalid={Boolean(errors.headline)}
          disabled={profile.isPending}
          className={FORM_CONTROL_CLASS}
          {...form.register("headline")}
        />
      </FormField>
      <FormField
        id="about-summary"
        label={t("fields.about")}
        hint={t("about.hint")}
        error={errors.summary?.message}
      >
        <Textarea
          id="about-summary"
          rows={8}
          maxLength={PROFILE_LIMITS.profileSummary}
          aria-invalid={Boolean(errors.summary)}
          disabled={profile.isPending}
          className="rounded-md"
          {...form.register("summary")}
        />
      </FormField>
    </SettingsFormDialog>
  )
}

export function SkillsDialog({ open, profile, onClose }: ListDialogProps) {
  const t = useTranslations("settings.entries")
  const issueText = useIssueText()
  const initial = () => profile.values().skills
  const [skills, setSkills] = useState<SkillInput[]>(initial)
  const [draft, setDraft] = useState("")
  const [outcome, setOutcome] = useState<Exclude<SkillAddOutcome, "added"> | null>(null)
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const [issue, setIssue] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setSkills(initial())
      setDraft("")
      setOutcome(null)
      setError(null)
      setIssue(null)
    }
  }
  const isDirty = JSON.stringify(skills) !== JSON.stringify(initial())

  const add = () => {
    const result = skillAddOutcome(
      skills.map((skill) => skill.name),
      draft,
    )
    setOutcome(result === "added" ? null : result)
    if (result !== "added") return
    setSkills((current) => [...current, { name: normalizeSkill(draft), origin: "manual" }])
    setDraft("")
  }

  const onSubmit = async (event?: React.BaseSyntheticEvent) => {
    event?.preventDefault()
    setError(null)
    setIssue(null)
    const result = await profile.save((current) => ({ ...current, skills }))
    if (result.ok) {
      onClose()
      return
    }
    setError(result.error)
    setIssue(sectionIssues(result.issues, "skills")[0]?.code ?? null)
  }

  return (
    <SettingsFormDialog
      open={open}
      title={t("skills.title")}
      description={t("skills.description", { max: PROFILE_LIMITS.skills })}
      isDirty={isDirty}
      isPending={profile.isPending}
      error={error}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <div className="flex gap-2">
        <Input
          aria-label={t("skills.add")}
          placeholder={t("skills.placeholder")}
          value={draft}
          maxLength={PROFILE_LIMITS.skill}
          disabled={profile.isPending}
          className={FORM_CONTROL_CLASS}
          onChange={(event) => {
            setDraft(event.target.value)
            setOutcome(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" className="h-10 rounded-md" disabled={profile.isPending} onClick={add}>
          <PlusIcon data-icon="inline-start" />
          {t("skills.add")}
        </Button>
      </div>
      {outcome ? <p className="text-xs font-medium text-destructive">{t(`skills.outcomes.${outcome}`)}</p> : null}
      {issue ? <p className="text-xs font-medium text-destructive">{issueText(issue)}</p> : null}
      <p className="text-xs text-muted-foreground">{t("skills.count", { count: skills.length, max: PROFILE_LIMITS.skills })}</p>
      <ul className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <li key={skill.name}>
            <span className="inline-flex items-center gap-1 rounded-full border bg-background py-1 pr-1 pl-3 text-sm">
              {skill.name}
              <button
                type="button"
                aria-label={t("skills.remove", { name: skill.name })}
                disabled={profile.isPending}
                onClick={() => setSkills((current) => current.filter((item) => item.name !== skill.name))}
                className="flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <XIcon className="size-3.5" aria-hidden />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </SettingsFormDialog>
  )
}

export function LanguagesDialog({ open, profile, onClose }: ListDialogProps) {
  const t = useTranslations("settings.entries")
  const issueText = useIssueText()
  const initial = () => profile.values().languages
  const [languages, setLanguages] = useState<LanguageInput[]>(initial)
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const [issues, setIssues] = useState<Readonly<Record<string, string>>>({})
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setLanguages(initial())
      setError(null)
      setIssues({})
    }
  }
  const isDirty = JSON.stringify(languages) !== JSON.stringify(initial())
  const update = (index: number, patch: Partial<LanguageInput>) =>
    setLanguages((current) => current.map((language, position) => (position === index ? { ...language, ...patch } : language)))

  const onSubmit = async (event?: React.BaseSyntheticEvent) => {
    event?.preventDefault()
    setError(null)
    setIssues({})
    const result = await profile.save((current) => ({ ...current, languages }))
    if (result.ok) {
      onClose()
      return
    }
    setError(result.error)
    setIssues(result.issues)
  }

  return (
    <SettingsFormDialog
      open={open}
      title={t("languages.title")}
      description={t("languages.description")}
      isDirty={isDirty}
      isPending={profile.isPending}
      error={error}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <ul className="flex flex-col gap-3">
        {languages.map((language, index) => {
          const nameIssue = issues[`languages.${index}.name`] ?? issues[`languages.${index}`]
          return (
            <li key={index} className="flex flex-col gap-1">
              <div className="flex items-start gap-2">
                <Input
                  aria-label={t("languages.name")}
                  placeholder={t("languages.name")}
                  value={language.name}
                  maxLength={PROFILE_LIMITS.language}
                  aria-invalid={Boolean(nameIssue)}
                  disabled={profile.isPending}
                  className={`${FORM_CONTROL_CLASS} flex-1`}
                  onChange={(event) => update(index, { name: event.target.value })}
                />
                <NativeSelect
                  aria-label={t("languages.level")}
                  value={language.level ?? ""}
                  disabled={profile.isPending}
                  className="w-44 [&_select]:h-10 [&_select]:rounded-md"
                  onChange={(event) => update(index, { level: event.target.value as LanguageInput["level"] })}
                >
                  <NativeSelectOption value="">{t("languages.noLevel")}</NativeSelectOption>
                  {LANGUAGE_LEVELS.map((level) => (
                    <NativeSelectOption key={level} value={level}>
                      {t(`languages.levels.${level}`)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 rounded-md"
                  aria-label={t("languages.remove", { name: language.name || t("languages.name") })}
                  disabled={profile.isPending}
                  onClick={() => setLanguages((current) => current.filter((_, position) => position !== index))}
                >
                  <XIcon />
                </Button>
              </div>
              {nameIssue ? <p className="text-xs font-medium text-destructive">{issueText(nameIssue)}</p> : null}
            </li>
          )
        })}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="h-10 self-start rounded-md"
        disabled={profile.isPending || languages.length >= PROFILE_LIMITS.languages}
        onClick={() => setLanguages((current) => [...current, { name: "", level: "", origin: "manual" }])}
      >
        <PlusIcon data-icon="inline-start" />
        {t("languages.add")}
      </Button>
    </SettingsFormDialog>
  )
}
