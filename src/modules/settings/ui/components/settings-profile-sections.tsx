"use client"

import { useState } from "react"
import { ExternalLinkIcon, MapPinIcon, PencilIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { ProfileFacts } from "@/modules/professional-profile/@types"
import {
  certificationEntrySchema,
  educationEntrySchema,
  experienceEntrySchema,
  projectEntrySchema,
} from "@/modules/professional-profile/validators/profile"
import { SETTINGS_VISIBLE_ENTRIES, SETTINGS_VISIBLE_SKILLS } from "@/modules/settings/constants/settings"
import { useEntryForm } from "@/modules/settings/hooks/use-entry-form"
import { useMonthLabel } from "@/modules/settings/hooks/use-month-label"
import { useProfileSave } from "@/modules/settings/hooks/use-profile-save"
import {
  CertificationEntryDialog,
  EducationEntryDialog,
  ExperienceEntryDialog,
  ProjectEntryDialog,
} from "@/modules/settings/ui/components/profile-entry-dialogs"
import { AboutDialog, LanguagesDialog, SkillsDialog } from "@/modules/settings/ui/components/profile-list-dialogs"
import {
  Chip,
  CollapsibleList,
  EmptyLine,
  EntityTile,
  SettingsSection,
} from "@/modules/settings/ui/components/settings-section"

type ListDialog = "about" | "skills" | "languages" | null

function monthRange(label: (month: string) => string, start: string | null, end: string | null, current: boolean, present: string) {
  if (!start) return null
  return `${label(start)} – ${current ? present : end ? label(end) : present}`
}

function EntryEditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="shrink-0 rounded-full text-muted-foreground"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <PencilIcon />
    </Button>
  )
}

export function SettingsProfileSections({ facts }: { facts: ProfileFacts | null }) {
  const t = useTranslations("settings.sections")
  const te = useTranslations("settings.entries")
  const monthLabel = useMonthLabel()
  const profile = useProfileSave(facts)
  const [listDialog, setListDialog] = useState<ListDialog>(null)
  const experienceForm = useEntryForm("experiences", experienceEntrySchema, profile)
  const educationForm = useEntryForm("education", educationEntrySchema, profile)
  const projectForm = useEntryForm("projects", projectEntrySchema, profile)
  const certificationForm = useEntryForm("certifications", certificationEntrySchema, profile)
  const present = t("experience.present")
  const experiences = facts?.experiences ?? []
  const education = facts?.education ?? []
  const skills = facts?.skills ?? []
  const projects = facts?.projects ?? []
  const languages = facts?.languages ?? []
  const certifications = facts?.certifications ?? []
  const closeList = () => setListDialog(null)

  return (
    <>
      <SettingsSection id="about" title={t("about.title")} onEdit={() => setListDialog("about")}>
        {facts?.summary ? (
          <p className="line-clamp-6 text-sm leading-6 whitespace-pre-line text-foreground">{facts.summary}</p>
        ) : (
          <EmptyLine>{t("about.empty")}</EmptyLine>
        )}
      </SettingsSection>

      <SettingsSection id="experience" title={t("experience.title")} onAdd={experienceForm.openNew}>
        {experiences.length === 0 ? (
          <EmptyLine>{t("experience.empty")}</EmptyLine>
        ) : (
          <CollapsibleList
            items={experiences}
            visible={SETTINGS_VISIBLE_ENTRIES}
            render={(experience, index) => (
              <li key={experience.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <EntityTile label={experience.organization} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{experience.title}</p>
                  <p className="text-sm text-foreground/85">
                    {[experience.organization, experience.employmentType ? te(`employmentTypes.${experience.employmentType}`) : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {monthRange(monthLabel, experience.startMonth, experience.endMonth, experience.current, present)}
                  </p>
                  {experience.location ? (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
                      {experience.location}
                    </p>
                  ) : null}
                  {experience.summary ? (
                    <p className="mt-2 line-clamp-3 text-sm leading-6 whitespace-pre-line text-foreground/85">{experience.summary}</p>
                  ) : null}
                </div>
                <EntryEditButton
                  label={t("editEntry", { name: experience.title })}
                  onClick={() => experienceForm.openEdit(index)}
                />
              </li>
            )}
          />
        )}
      </SettingsSection>

      <SettingsSection id="education" title={t("education.title")} onAdd={educationForm.openNew}>
        {education.length === 0 ? (
          <EmptyLine>{t("education.empty")}</EmptyLine>
        ) : (
          <CollapsibleList
            items={education}
            visible={SETTINGS_VISIBLE_ENTRIES}
            render={(entry, index) => (
              <li key={entry.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <EntityTile label={entry.institution} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{entry.institution}</p>
                  <p className="text-sm text-foreground/85">{[entry.qualification, entry.fieldOfStudy].filter(Boolean).join(", ")}</p>
                  {entry.startYear || entry.endYear ? (
                    <p className="text-xs text-muted-foreground">{[entry.startYear, entry.endYear].filter(Boolean).join(" – ")}</p>
                  ) : null}
                </div>
                <EntryEditButton label={t("editEntry", { name: entry.institution })} onClick={() => educationForm.openEdit(index)} />
              </li>
            )}
          />
        )}
      </SettingsSection>

      <SettingsSection
        id="skills"
        title={t("skills.title")}
        caption={t("skills.count", { count: skills.length })}
        onEdit={() => setListDialog("skills")}
      >
        {skills.length === 0 ? (
          <EmptyLine>{t("skills.empty")}</EmptyLine>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {skills.slice(0, SETTINGS_VISIBLE_SKILLS).map((skill) => (
              <Chip key={skill.name}>{skill.name}</Chip>
            ))}
            {skills.length > SETTINGS_VISIBLE_SKILLS ? (
              <Chip tone="brand">{t("more", { count: skills.length - SETTINGS_VISIBLE_SKILLS })}</Chip>
            ) : null}
          </div>
        )}
      </SettingsSection>

      <SettingsSection id="projects" title={t("projects.title")} onAdd={projectForm.openNew}>
        {projects.length === 0 ? (
          <EmptyLine>{t("projects.empty")}</EmptyLine>
        ) : (
          <CollapsibleList
            items={projects}
            visible={SETTINGS_VISIBLE_ENTRIES}
            render={(project, index) => (
              <li key={project.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    {project.name}
                    {project.url ? (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={t("projects.open", { name: project.name })}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLinkIcon className="size-3.5" aria-hidden />
                      </a>
                    ) : null}
                  </p>
                  {project.role ? <p className="text-sm text-foreground/85">{project.role}</p> : null}
                  {project.startMonth ? (
                    <p className="text-xs text-muted-foreground">
                      {monthRange(monthLabel, project.startMonth, project.endMonth, false, present)}
                    </p>
                  ) : null}
                  {project.summary ? <p className="mt-1.5 line-clamp-2 text-sm text-foreground/85">{project.summary}</p> : null}
                </div>
                <EntryEditButton label={t("editEntry", { name: project.name })} onClick={() => projectForm.openEdit(index)} />
              </li>
            )}
          />
        )}
      </SettingsSection>

      <SettingsSection id="languages" title={t("languages.title")} onEdit={() => setListDialog("languages")}>
        {languages.length === 0 ? (
          <EmptyLine>{t("languages.empty")}</EmptyLine>
        ) : (
          <ul className="flex flex-col gap-2">
            {languages.map((language) => (
              <li key={language.name}>
                <p className="text-sm font-semibold text-foreground">{language.name}</p>
                <p className="text-xs text-muted-foreground">
                  {language.level ? te(`languages.levels.${language.level}`) : te("languages.noLevel")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      <SettingsSection id="certifications" title={t("certifications.title")} onAdd={certificationForm.openNew}>
        {certifications.length === 0 ? (
          <EmptyLine>{t("certifications.empty")}</EmptyLine>
        ) : (
          <CollapsibleList
            items={certifications}
            visible={SETTINGS_VISIBLE_ENTRIES}
            render={(certification, index) => (
              <li key={certification.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <EntityTile label={certification.issuer ?? certification.name} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{certification.name}</p>
                  {certification.issuer ? <p className="text-sm text-foreground/85">{certification.issuer}</p> : null}
                  {certification.issueMonth ? (
                    <p className="text-xs text-muted-foreground">
                      {t("certifications.issued", { month: monthLabel(certification.issueMonth) })}
                    </p>
                  ) : null}
                </div>
                <EntryEditButton
                  label={t("editEntry", { name: certification.name })}
                  onClick={() => certificationForm.openEdit(index)}
                />
              </li>
            )}
          />
        )}
      </SettingsSection>

      <ExperienceEntryDialog editor={experienceForm} />
      <EducationEntryDialog editor={educationForm} />
      <ProjectEntryDialog editor={projectForm} />
      <CertificationEntryDialog editor={certificationForm} />
      <AboutDialog open={listDialog === "about"} profile={profile} onClose={closeList} />
      <SkillsDialog open={listDialog === "skills"} profile={profile} onClose={closeList} />
      <LanguagesDialog open={listDialog === "languages"} profile={profile} onClose={closeList} />
    </>
  )
}
