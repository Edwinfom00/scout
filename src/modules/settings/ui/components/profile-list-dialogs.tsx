"use client"

import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import { useEntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import { EntryDescribePanel, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { LanguageListField } from "@/modules/onboarding/ui/components/language-list-field"
import { BORDERLESS_INPUT_CLASS } from "@/modules/onboarding/ui/components/profile-format"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"
import { SkillSearch } from "@/modules/onboarding/ui/components/skill-search"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { useProfileSectionForm } from "@/modules/settings/hooks/use-profile-section-form"
import type { ProfileSave } from "@/modules/settings/hooks/use-profile-save"
import { SettingsSectionDialog } from "@/modules/settings/ui/components/settings-section-dialog"
import { foldSkill } from "@/modules/settings/validators/profile-skills"

type SectionDialogProps = {
  open: boolean
  profile: ProfileSave
  assist: ProfileAssistState
  agent: DescribeAgent
  onClose: () => void
}

const ABOUT_TITLE_ID = "settings-about-headline"
const SKILLS_TITLE_ID = "profile-skills-input"
const LANGUAGES_TITLE_ID = "settings-languages-title"

function useSaveErrorText() {
  const t = useTranslations("settings.form")
  return (error: string | null) => (error ? t(`errors.${error}` as never) : null)
}

export function AboutDialog({ open, profile, assist, agent, onClose }: SectionDialogProps) {
  const t = useTranslations("settings.entries")
  const tp = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const errorText = useSaveErrorText()
  const section = useProfileSectionForm(profile)
  const { form } = section
  const errors = form.formState.errors
  const summary = useWatch({ control: form.control, name: "summary" }) ?? ""
  const describe = useEntryDescribe("about", (entry) => {
    for (const field of ["headline", "summary"] as const) {
      if (!entry.unknownFields.includes(field)) form.setValue(field, entry[field], { shouldDirty: true })
    }
  })

  const submit = async () => {
    const saved = await section.save((current, edited) => ({
      ...current,
      headline: edited.headline ?? "",
      summary: edited.summary ?? "",
    }))
    if (saved) {
      describe.reset()
      onClose()
    }
  }

  return (
    <SettingsSectionDialog
      open={open}
      title={t("about.title")}
      description={t("about.description")}
      titleFieldId={ABOUT_TITLE_ID}
      isDirty={section.isDirty}
      isPending={section.isPending}
      error={errorText(section.error)}
      assist={assist}
      describe={describe}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <EntryDescribePanel kind="about" describe={describe} agent={agent} />
      <Input
        id={ABOUT_TITLE_ID}
        autoComplete="off"
        placeholder={tp("headline.label")}
        aria-label={tp("headline.label")}
        maxLength={PROFILE_LIMITS.headline}
        aria-invalid={!!errors.headline}
        className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
        {...form.register("headline")}
      />
      <FieldError errors={[errors.headline && { message: issueMessage(errors.headline.message, "headline") }]} />
      <Textarea
        aria-label={tp("summary.label")}
        placeholder={tp("summary.placeholder")}
        maxLength={PROFILE_LIMITS.profileSummary}
        aria-invalid={!!errors.summary}
        className={cn(BORDERLESS_INPUT_CLASS, "min-h-48 resize-none text-sm leading-6")}
        {...form.register("summary")}
      />
      <p className="text-right text-[11px] text-muted-foreground tabular-nums">
        {summary.length} / {PROFILE_LIMITS.profileSummary}
      </p>
      <FieldError errors={[errors.summary && { message: issueMessage(errors.summary.message, "summary") }]} />
    </SettingsSectionDialog>
  )
}

export function SkillsDialog({ open, profile, assist, onClose }: SectionDialogProps) {
  const t = useTranslations("settings.entries")
  const errorText = useSaveErrorText()
  const section = useProfileSectionForm(profile)

  const submit = async () => {
    const saved = await section.save((current, edited) => ({ ...current, skills: edited.skills ?? [] }))
    if (saved) onClose()
  }

  return (
    <SettingsSectionDialog
      open={open}
      title={t("skills.title")}
      description={t("skills.description", { max: PROFILE_LIMITS.skills })}
      titleFieldId={SKILLS_TITLE_ID}
      isDirty={section.isDirty}
      isPending={section.isPending}
      error={errorText(section.error)}
      assist={assist}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <SkillSearch
        form={section.form}
        skills={section.skills}
        addSkill={section.addSkill}
        assist={assist}
        disabled={section.isPending}
      />
    </SettingsSectionDialog>
  )
}

export function LanguagesDialog({ open, profile, assist, agent, onClose }: SectionDialogProps) {
  const t = useTranslations("settings.entries")
  const errorText = useSaveErrorText()
  const section = useProfileSectionForm(profile)
  const { form, languages } = section
  const describe = useEntryDescribe("languages", (entry) => {
    const current = form.getValues("languages") ?? []
    let count = current.length
    for (const language of entry.languages) {
      const index = current.findIndex((item) => foldSkill(item.name) === foldSkill(language.name))
      if (index >= 0) {
        if (!current[index]?.level && language.level) {
          form.setValue(`languages.${index}.level`, language.level, { shouldDirty: true })
        }
        continue
      }
      if (count >= PROFILE_LIMITS.languages) break
      languages.append({ name: language.name, level: language.level, origin: "ai_assisted" }, { shouldFocus: false })
      count += 1
    }
  })

  const submit = async () => {
    const saved = await section.save((current, edited) => ({ ...current, languages: edited.languages ?? [] }))
    if (saved) {
      describe.reset()
      onClose()
    }
  }

  return (
    <SettingsSectionDialog
      open={open}
      title={t("languages.title")}
      description={t("languages.description")}
      titleFieldId={LANGUAGES_TITLE_ID}
      isDirty={section.isDirty}
      isPending={section.isPending}
      error={errorText(section.error)}
      assist={assist}
      describe={describe}
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <EntryDescribePanel kind="languages" describe={describe} agent={agent} />
      <h2 id={LANGUAGES_TITLE_ID} tabIndex={-1} className="pb-1 text-lg font-semibold outline-none">
        {t("languages.title")}
      </h2>
      <LanguageListField form={form} languages={languages} isPending={section.isPending} />
    </SettingsSectionDialog>
  )
}
