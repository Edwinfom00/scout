"use client"

import { CircleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useFormState, useWatch } from "react-hook-form"
import { PROFILE_ISSUE_SUMMARY_ID } from "@/modules/onboarding/constants/messages"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import {
  issueCodeOf,
  useEntryIssueMessage,
  useProfileIssueMessage,
  type IssueEntryKind,
} from "@/modules/onboarding/ui/components/profile-issue"

type ProfileIssueSummaryProps = {
  form: ConfirmProfile["form"]
  onNewExperience: (describe: boolean) => void
  onEditExperience: (index: number) => void
  onEditEducation: (index: number) => void
  onEditProject: (index: number) => void
  onEditCertification: (index: number) => void
}

type ProblemItem = {
  key: string
  label: string
  message: string
  onSelect?: () => void
}

type EntrySection = {
  section: "experiences" | "education" | "projects" | "certifications"
  kind: IssueEntryKind
  legendKey: "experience.legend" | "education.legend" | "projects.legend" | "certifications.legend"
  untitledKey: "experience.untitled" | "education.untitled" | "projects.untitled" | "certifications.untitled"
  titleOf: (entry: Record<string, unknown> | undefined) => unknown
  open: (index: number) => void
}

function focusById(id: string) {
  const element = document.getElementById(id)
  element?.scrollIntoView({ block: "center", behavior: "smooth" })
  element?.focus({ preventScroll: true })
}

function sectionRootCode(node: unknown) {
  const error = node as { message?: unknown; root?: { message?: unknown } } | undefined
  if (typeof error?.message === "string" && error.message !== "") return error.message
  if (typeof error?.root?.message === "string" && error.root.message !== "") return error.root.message
  return null
}

function textOf(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

export function ProfileIssueSummary({
  form,
  onNewExperience,
  onEditExperience,
  onEditEducation,
  onEditProject,
  onEditCertification,
}: ProfileIssueSummaryProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const entryIssue = useEntryIssueMessage()
  const { errors, isSubmitted } = useFormState({ control: form.control })
  const values = useWatch({ control: form.control })

  if (!isSubmitted) return null

  const items: ProblemItem[] = []
  const push = (key: string, label: string, message: string | null | undefined, onSelect?: () => void) => {
    if (message) items.push({ key, label, message, onSelect })
  }

  push("headline", t("headline.label"), issueMessage(issueCodeOf(errors.headline), "headline"), () =>
    focusById("profile-headline"),
  )
  push("summary", t("summary.legend"), issueMessage(issueCodeOf(errors.summary), "summary"), () =>
    focusById("profile-summary"),
  )

  const entrySections: EntrySection[] = [
    {
      section: "experiences",
      kind: "experience",
      legendKey: "experience.legend",
      untitledKey: "experience.untitled",
      titleOf: (entry) => entry?.title,
      open: onEditExperience,
    },
    {
      section: "education",
      kind: "education",
      legendKey: "education.legend",
      untitledKey: "education.untitled",
      titleOf: (entry) => entry?.qualification,
      open: onEditEducation,
    },
    {
      section: "projects",
      kind: "project",
      legendKey: "projects.legend",
      untitledKey: "projects.untitled",
      titleOf: (entry) => entry?.name,
      open: onEditProject,
    },
    {
      section: "certifications",
      kind: "certification",
      legendKey: "certifications.legend",
      untitledKey: "certifications.untitled",
      titleOf: (entry) => entry?.name,
      open: onEditCertification,
    },
  ]

  for (const { section, kind, legendKey, untitledKey, titleOf, open } of entrySections) {
    const sectionErrors = errors[section]
    const rootCode = sectionRootCode(sectionErrors)
    push(
      section,
      t(legendKey),
      issueMessage(rootCode, `sections.${section}`),
      section === "experiences" && rootCode === "history_required" ? () => onNewExperience(false) : undefined,
    )
    const entries = (values[section] ?? []) as (Record<string, unknown> | undefined)[]
    entries.forEach((entry, index) => {
      const entryErrors = Array.isArray(sectionErrors) ? sectionErrors[index] : undefined
      if (!entryErrors) return
      const title = textOf(titleOf(entry)) || t(untitledKey, { number: index + 1 })
      push(`${section}.${index}`, `${t(legendKey)} · ${title}`, entryIssue(kind, entryErrors), () => open(index))
    })
  }

  const skillErrors = errors.skills
  const skillItemCode = Array.isArray(skillErrors)
    ? issueCodeOf(skillErrors.map((item) => item?.name))
    : null
  push(
    "skills",
    t("skills.legend"),
    skillItemCode
      ? issueMessage(skillItemCode, "skill.name")
      : issueMessage(sectionRootCode(skillErrors), "sections.skills"),
    () => focusById("profile-skills-input"),
  )

  const listSections = [
    { section: "languages", legendKey: "languages.legend", field: "name", target: "language.name", inputId: "profile-language" },
    { section: "links", legendKey: "links.legend", field: "url", target: "link.url", inputId: "profile-link" },
  ] as const
  for (const { section, legendKey, field, target, inputId } of listSections) {
    const sectionErrors = errors[section]
    push(section, t(legendKey), issueMessage(sectionRootCode(sectionErrors), `sections.${section}`))
    if (!Array.isArray(sectionErrors)) continue
    sectionErrors.forEach((entryErrors, index) => {
      const fieldError = (entryErrors as Record<string, unknown> | undefined)?.[field]
      push(`${section}.${index}`, t(legendKey), issueMessage(issueCodeOf(fieldError), target), () =>
        focusById(`${inputId}-${index}`),
      )
    })
  }

  if (items.length === 0) return null

  return (
    <div
      id={PROFILE_ISSUE_SUMMARY_ID}
      tabIndex={-1}
      role="alert"
      className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 outline-none focus-visible:ring-2 focus-visible:ring-destructive/30"
    >
      <div className="flex items-start gap-2">
        <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-destructive">{t("issueSummary.title", { count: items.length })}</p>
          <p className="text-xs text-muted-foreground">{t("issueSummary.hint")}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-0.5 pl-4">
        {items.map((item) => (
          <li key={item.key}>
            {item.onSelect ? (
              <button
                type="button"
                onClick={item.onSelect}
                className="flex w-full flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10"
              >
                <span className="text-xs text-muted-foreground">{item.label}</span>
                <span className="text-sm text-pretty">{item.message}</span>
              </button>
            ) : (
              <div className="flex flex-col gap-0.5 px-2 py-1.5">
                <span className="text-xs text-muted-foreground">{item.label}</span>
                <span className="text-sm text-pretty">{item.message}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
