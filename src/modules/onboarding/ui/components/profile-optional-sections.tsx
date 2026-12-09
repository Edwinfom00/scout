"use client"

import { useState } from "react"
import { AwardIcon, FolderKanbanIcon, LanguagesIcon, PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { blankLanguage, blankLink } from "@/modules/onboarding/hooks/profile-entry-values"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import type { OPTIONAL_PROFILE_SECTIONS } from "@/modules/professional-profile/constants/profile"
import { LANGUAGE_LEVELS, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { linkKindOf, normalizeProfileUrl } from "@/modules/professional-profile/validators/profile-links"
import { LinkKindIcon } from "@/modules/onboarding/ui/components/link-kind-icon"
import { ProfileEntryList, type ProfileEntryRow } from "@/modules/onboarding/ui/components/profile-entry-list"
import { useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"
import { useEntryIssueMessage, useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"

type OptionalSection = (typeof OPTIONAL_PROFILE_SECTIONS)[number]

const SECTION_ORDER: readonly OptionalSection[] = ["summary", "projects", "languages", "certifications", "links"]

type ProfileOptionalSectionsProps = Pick<
  ConfirmProfile,
  "form" | "projects" | "languages" | "certifications" | "links" | "isPending"
> & {
  onNewProject: () => void
  onEditProject: (index: number) => void
  onNewCertification: () => void
  onEditCertification: (index: number) => void
}

function focusLater(selector: string) {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus())
}

export function ProfileOptionalSections({
  form,
  projects,
  languages,
  certifications,
  links,
  isPending,
  onNewProject,
  onEditProject,
  onNewCertification,
  onEditCertification,
}: ProfileOptionalSectionsProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const entryIssue = useEntryIssueMessage()
  const monthLabel = useMonthLabel()
  const [opened, setOpened] = useState<ReadonlySet<OptionalSection>>(new Set())
  const errors = form.formState.errors
  const summary = useWatch({ control: form.control, name: "summary" }) ?? ""
  const projectValues = useWatch({ control: form.control, name: "projects" }) ?? []
  const languageValues = useWatch({ control: form.control, name: "languages" }) ?? []
  const certificationValues = useWatch({ control: form.control, name: "certifications" }) ?? []
  const linkValues = useWatch({ control: form.control, name: "links" }) ?? []

  const hasContent: Record<OptionalSection, boolean> = {
    summary: summary.trim() !== "",
    projects: projectValues.length > 0,
    languages: languageValues.length > 0,
    certifications: certificationValues.length > 0,
    links: linkValues.length > 0,
  }
  const visible = SECTION_ORDER.filter((section) => opened.has(section) || hasContent[section])
  const hidden = SECTION_ORDER.filter((section) => !visible.includes(section))

  const open = (section: OptionalSection) => {
    setOpened((current) => new Set(current).add(section))
    if (section === "summary") focusLater("#profile-summary")
    if (section === "projects") onNewProject()
    if (section === "certifications") onNewCertification()
    if (section === "languages") {
      languages.append(blankLanguage(), { shouldFocus: false })
      focusLater(`#profile-language-${languages.fields.length}`)
    }
    if (section === "links") {
      links.append(blankLink(), { shouldFocus: false })
      focusLater(`#profile-link-${links.fields.length}`)
    }
  }

  const projectPeriod = (start?: string, end?: string) => {
    if (!start) return ""
    const from = monthLabel(start)
    if (end === start) return from
    return `${from} – ${monthLabel(end ?? "") || "…"}`
  }

  const projectRows: ProfileEntryRow[] = projectValues.map((project, index) => ({
    key: projects.fields[index]?.fieldKey ?? project.id ?? String(index),
    title: project.name?.trim() || t("projects.untitled", { number: index + 1 }),
    meta: [
      project.role?.trim(),
      projectPeriod(project.startMonth, project.endMonth),
      (project.skills ?? []).slice(0, 3).join(", "),
    ]
      .filter(Boolean)
      .join(" · "),
    origin: project.origin,
    issue: entryIssue("project", errors.projects?.[index]),
  }))

  const certificationRows: ProfileEntryRow[] = certificationValues.map((certification, index) => ({
    key: certifications.fields[index]?.fieldKey ?? certification.id ?? String(index),
    title: certification.name?.trim() || t("certifications.untitled", { number: index + 1 }),
    meta: [
      certification.issuer?.trim(),
      certification.issueMonth ? monthLabel(certification.issueMonth) : "",
      certification.expiryMonth
        ? t("certifications.fields.expiresValue", { month: monthLabel(certification.expiryMonth) })
        : "",
    ]
      .filter(Boolean)
      .join(" · "),
    origin: certification.origin,
    issue: entryIssue("certification", errors.certifications?.[index]),
  }))

  const sectionHeader = (section: OptionalSection) => (
    <>
      <FieldLegend>{t(`${section}.legend`)}</FieldLegend>
      <FieldDescription>{t(`${section}.hint`)}</FieldDescription>
    </>
  )

  const addButton = (label: string, onClick: () => void, full: boolean, icon = <PlusIcon data-icon="inline-start" />) => (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="self-start rounded-md"
      disabled={isPending || full}
      onClick={onClick}
    >
      {icon}
      {label}
    </Button>
  )

  const renderSection = (section: OptionalSection) => {
    switch (section) {
      case "summary":
        return (
          <FieldSet key={section} data-invalid={!!errors.summary} className="animate-in fade-in-0 slide-in-from-top-1 duration-200">
            {sectionHeader(section)}
            <Textarea
              id="profile-summary"
              rows={4}
              maxLength={PROFILE_LIMITS.profileSummary}
              placeholder={t("summary.placeholder")}
              aria-invalid={!!errors.summary}
              disabled={isPending}
              className="field-sizing-content max-h-80 min-h-24 resize-none rounded-md text-sm leading-6"
              {...form.register("summary")}
            />
            <p className="-mt-1 text-right text-[11px] text-muted-foreground tabular-nums">
              {summary.length} / {PROFILE_LIMITS.profileSummary}
            </p>
            <FieldError errors={[errors.summary && { message: issueMessage(errors.summary.message, "summary") }]} />
          </FieldSet>
        )
      case "projects":
        return (
          <FieldSet key={section} className="min-w-0 animate-in fade-in-0 slide-in-from-top-1 duration-200">
            {sectionHeader(section)}
            <ProfileEntryList
              rows={projectRows}
              dragType="profile-project"
              icon={<FolderKanbanIcon aria-hidden="true" />}
              emptyText={t("projects.empty")}
              disabled={isPending}
              onOpen={onEditProject}
              onRemove={(index) => projects.remove(index)}
              onMove={(from, to) => projects.move(from, to)}
            />
            {addButton(t("projects.add"), onNewProject, projects.fields.length >= PROFILE_LIMITS.projects)}
          </FieldSet>
        )
      case "certifications":
        return (
          <FieldSet key={section} className="min-w-0 animate-in fade-in-0 slide-in-from-top-1 duration-200">
            {sectionHeader(section)}
            <ProfileEntryList
              rows={certificationRows}
              dragType="profile-certification"
              icon={<AwardIcon aria-hidden="true" />}
              emptyText={t("certifications.empty")}
              disabled={isPending}
              onOpen={onEditCertification}
              onRemove={(index) => certifications.remove(index)}
              onMove={(from, to) => certifications.move(from, to)}
            />
            {addButton(
              t("certifications.add"),
              onNewCertification,
              certifications.fields.length >= PROFILE_LIMITS.certifications,
            )}
          </FieldSet>
        )
      case "languages":
        return (
          <FieldSet key={section} className="min-w-0 animate-in fade-in-0 slide-in-from-top-1 duration-200">
            {sectionHeader(section)}
            {languages.fields.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {languages.fields.map((field, index) => {
                  const level = languageValues[index]?.level ?? ""
                  const fieldErrors = errors.languages?.[index]
                  return (
                    <li key={field.fieldKey} className="flex flex-col gap-1 animate-in fade-in-0 duration-150">
                      <div className="flex items-center gap-2">
                        <LanguagesIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                        <Input
                          id={`profile-language-${index}`}
                          autoComplete="off"
                          maxLength={PROFILE_LIMITS.language}
                          placeholder={t("languages.placeholder")}
                          aria-label={t("languages.name", { number: index + 1 })}
                          aria-invalid={!!fieldErrors?.name}
                          disabled={isPending}
                          className="h-9 min-w-0 flex-1 rounded-md"
                          {...form.register(`languages.${index}.name`)}
                        />
                        <PropertyPicker
                          selected={level}
                          onSelect={(value) =>
                            form.setValue(`languages.${index}.level`, value as (typeof LANGUAGE_LEVELS)[number] | "", {
                              shouldDirty: true,
                            })
                          }
                          placeholder={t("languages.levelLabel")}
                          emptyText={t("dialog.noMatch")}
                          options={[
                            { value: "", label: t("languages.noLevel") },
                            ...LANGUAGE_LEVELS.map((value) => ({ value, label: t(`languages.levels.${value}`) })),
                          ]}
                          render={
                            <button
                              type="button"
                              disabled={isPending}
                              className={cn(PROPERTY_PILL_CLASS, "h-9 shrink-0 rounded-md", !level && "text-muted-foreground")}
                            />
                          }
                        >
                          <span>{level ? t(`languages.levels.${level}`) : t("languages.levelLabel")}</span>
                        </PropertyPicker>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="shrink-0 rounded-md text-muted-foreground"
                          aria-label={t("languages.remove", { name: languageValues[index]?.name || index + 1 })}
                          disabled={isPending}
                          onClick={() => languages.remove(index)}
                        >
                          <XIcon />
                        </Button>
                      </div>
                      <FieldError
                        className="pl-5.5"
                        errors={[fieldErrors?.name && { message: issueMessage(fieldErrors.name.message, "language.name") }]}
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">{t("languages.empty")}</p>
            )}
            {addButton(
              t("languages.add"),
              () => {
                languages.append(blankLanguage(), { shouldFocus: false })
                focusLater(`#profile-language-${languages.fields.length}`)
              },
              languages.fields.length >= PROFILE_LIMITS.languages,
            )}
          </FieldSet>
        )
      case "links":
        return (
          <FieldSet key={section} className="min-w-0 animate-in fade-in-0 slide-in-from-top-1 duration-200">
            {sectionHeader(section)}
            {links.fields.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {links.fields.map((field, index) => {
                  const url = linkValues[index]?.url ?? ""
                  const normalized = normalizeProfileUrl(url)
                  const fieldErrors = errors.links?.[index]
                  return (
                    <li key={field.fieldKey} className="flex flex-col gap-1 animate-in fade-in-0 duration-150">
                      <div className="flex items-center gap-2">
                        <LinkKindIcon
                          kind={normalized ? linkKindOf(normalized) : "website"}
                          className={cn(!normalized && "text-muted-foreground")}
                        />
                        <Input
                          id={`profile-link-${index}`}
                          type="url"
                          inputMode="url"
                          autoComplete="url"
                          maxLength={PROFILE_LIMITS.url}
                          placeholder={t("links.placeholder")}
                          aria-label={t("links.url", { number: index + 1 })}
                          aria-invalid={!!fieldErrors?.url}
                          disabled={isPending}
                          className="h-9 min-w-0 flex-1 rounded-md"
                          {...form.register(`links.${index}.url`)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="shrink-0 rounded-md text-muted-foreground"
                          aria-label={t("links.remove", { url: url || index + 1 })}
                          disabled={isPending}
                          onClick={() => links.remove(index)}
                        >
                          <XIcon />
                        </Button>
                      </div>
                      <FieldError
                        className="pl-5.5"
                        errors={[fieldErrors?.url && { message: issueMessage(fieldErrors.url.message, "link.url") }]}
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">{t("links.empty")}</p>
            )}
            {addButton(
              t("links.add"),
              () => {
                links.append(blankLink(), { shouldFocus: false })
                focusLater(`#profile-link-${links.fields.length}`)
              },
              links.fields.length >= PROFILE_LIMITS.links,
            )}
          </FieldSet>
        )
    }
  }

  return (
    <>
      {visible.map(renderSection)}
      {hidden.length > 0 ? (
        <div className="flex flex-col gap-2.5 rounded-md border border-dashed px-3.5 py-3">
          <p className="text-sm font-medium">{t("more.title")}</p>
          <p className="-mt-1.5 text-xs text-pretty text-muted-foreground">{t("more.hint")}</p>
          <div className="flex flex-wrap gap-1.5">
            {hidden.map((section) => (
              <button
                key={section}
                type="button"
                disabled={isPending}
                onClick={() => open(section)}
                className={cn(PROPERTY_PILL_CLASS, "bg-background hover:border-foreground/20")}
              >
                <PlusIcon aria-hidden="true" />
                <span>{t(`more.sections.${section}`)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  )
}
