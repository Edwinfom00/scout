"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ExternalLinkIcon, MapPinIcon, PencilIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import {
  blankCertification,
  blankEducation,
  blankExperience,
  blankProject,
  certificationFromProposal,
  educationFromProposal,
  experienceFromProposal,
  projectFromProposal,
} from "@/modules/onboarding/hooks/profile-entry-values"
import { useEntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import { CertificationDialog } from "@/modules/onboarding/ui/components/certification-dialog"
import { EducationDialog } from "@/modules/onboarding/ui/components/education-dialog"
import { ExperienceDialog } from "@/modules/onboarding/ui/components/experience-dialog"
import { personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { ProjectDialog } from "@/modules/onboarding/ui/components/project-dialog"
import { SkillIcon } from "@/modules/onboarding/ui/components/skill-icon"
import {
  certificationEntrySchema,
  educationEntrySchema,
  experienceEntrySchema,
  projectEntrySchema,
} from "@/modules/professional-profile/validators/profile"
import { SETTINGS_VISIBLE_ENTRIES, SETTINGS_VISIBLE_SKILLS } from "@/modules/settings/constants/settings"
import { useSettingsEntry } from "@/modules/settings/hooks/use-entry-form"
import { useMonthLabel } from "@/modules/settings/hooks/use-month-label"
import { useProfileSave } from "@/modules/settings/hooks/use-profile-save"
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

export function SettingsProfileSections({ onboarding }: { onboarding: Pick<OnboardingOverview, "profile" | "persona"> }) {
  const t = useTranslations("settings.sections")
  const te = useTranslations("settings.entries")
  const breadcrumb = useTranslations("settings.form")("breadcrumb")
  const monthLabel = useMonthLabel()
  const { profile: profileOverview, persona } = onboarding
  const facts = profileOverview.current?.facts ?? null
  const assist = profileOverview.assist
  const ownerKey = profileOverview.draftKey
  const agent = {
    name: persona.current?.displayName ?? persona.catalog.defaults.displayName,
    avatarImage: persona.current?.avatarImage ?? "",
    style: personaAccentStyle(persona.catalog, persona.current?.accentColorKey),
  }
  const profile = useProfileSave(facts)
  const [listDialog, setListDialog] = useState<ListDialog>(null)
  const [listOpenCount, setListOpenCount] = useState(0)
  const openList = (dialog: Exclude<ListDialog, null>) => {
    setListOpenCount((count) => count + 1)
    setListDialog(dialog)
  }

  const experienceEntry = useSettingsEntry({
    kind: "experience",
    resolver: zodResolver(experienceEntrySchema),
    blank: blankExperience,
    profile,
    ownerKey,
  })
  const educationEntry = useSettingsEntry({
    kind: "education",
    resolver: zodResolver(educationEntrySchema),
    blank: blankEducation,
    profile,
    ownerKey,
  })
  const projectEntry = useSettingsEntry({
    kind: "project",
    resolver: zodResolver(projectEntrySchema),
    blank: blankProject,
    profile,
    ownerKey,
  })
  const certificationEntry = useSettingsEntry({
    kind: "certification",
    resolver: zodResolver(certificationEntrySchema),
    blank: blankCertification,
    profile,
    ownerKey,
  })
  const experienceDescribe = useEntryDescribe("experience", (entry) =>
    experienceEntry.editor.apply(experienceFromProposal(entry)),
  )
  const educationDescribe = useEntryDescribe("education", (entry) =>
    educationEntry.editor.apply(educationFromProposal(entry)),
  )
  const projectDescribe = useEntryDescribe("project", (entry) => projectEntry.editor.apply(projectFromProposal(entry)))
  const certificationDescribe = useEntryDescribe("certification", (entry) =>
    certificationEntry.editor.apply(certificationFromProposal(entry)),
  )
  const withFreshDescribe = (reset: () => void, open: () => void) => () => {
    reset()
    open()
  }
  const experienceForm = {
    openNew: withFreshDescribe(experienceDescribe.reset, experienceEntry.openNew),
    openEdit: (index: number) => withFreshDescribe(experienceDescribe.reset, () => experienceEntry.openEdit(index))(),
  }
  const educationForm = {
    openNew: withFreshDescribe(educationDescribe.reset, educationEntry.openNew),
    openEdit: (index: number) => withFreshDescribe(educationDescribe.reset, () => educationEntry.openEdit(index))(),
  }
  const projectForm = {
    openNew: withFreshDescribe(projectDescribe.reset, projectEntry.openNew),
    openEdit: (index: number) => withFreshDescribe(projectDescribe.reset, () => projectEntry.openEdit(index))(),
  }
  const certificationForm = {
    openNew: withFreshDescribe(certificationDescribe.reset, certificationEntry.openNew),
    openEdit: (index: number) => withFreshDescribe(certificationDescribe.reset, () => certificationEntry.openEdit(index))(),
  }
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
      <SettingsSection id="about" title={t("about.title")} onEdit={() => openList("about")}>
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
        onEdit={() => openList("skills")}
      >
        {skills.length === 0 ? (
          <EmptyLine>{t("skills.empty")}</EmptyLine>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {skills.slice(0, SETTINGS_VISIBLE_SKILLS).map((skill) => (
              <Chip key={skill.name}>
                <SkillIcon name={skill.name} />
                {skill.name}
              </Chip>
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

      <SettingsSection id="languages" title={t("languages.title")} onEdit={() => openList("languages")}>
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

      <ExperienceDialog
        editor={experienceEntry.editor}
        describe={experienceDescribe}
        assist={assist}
        agent={agent}
        persistence={experienceEntry.persistence}
        breadcrumb={breadcrumb}
      />
      <EducationDialog
        editor={educationEntry.editor}
        describe={educationDescribe}
        assist={assist}
        agent={agent}
        persistence={educationEntry.persistence}
        breadcrumb={breadcrumb}
      />
      <ProjectDialog
        editor={projectEntry.editor}
        describe={projectDescribe}
        assist={assist}
        agent={agent}
        persistence={projectEntry.persistence}
        breadcrumb={breadcrumb}
      />
      <CertificationDialog
        editor={certificationEntry.editor}
        describe={certificationDescribe}
        assist={assist}
        agent={agent}
        persistence={certificationEntry.persistence}
        breadcrumb={breadcrumb}
      />
      <AboutDialog
        key={`about-${listOpenCount}`}
        open={listDialog === "about"}
        profile={profile}
        assist={assist}
        agent={agent}
        onClose={closeList}
      />
      <SkillsDialog
        key={`skills-${listOpenCount}`}
        open={listDialog === "skills"}
        profile={profile}
        assist={assist}
        agent={agent}
        onClose={closeList}
      />
      <LanguagesDialog
        key={`languages-${listOpenCount}`}
        open={listDialog === "languages"}
        profile={profile}
        assist={assist}
        agent={agent}
        onClose={closeList}
      />
    </>
  )
}
