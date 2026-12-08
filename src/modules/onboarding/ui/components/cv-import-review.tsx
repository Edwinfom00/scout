"use client"

import { useState } from "react"
import { CheckIcon, ChevronDownIcon, TriangleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import {
  CV_REVIEW_SECTIONS,
  isSelectable,
  type CvReviewItem,
  type CvReviewSection,
} from "@/modules/onboarding/hooks/cv-import-merge"
import type { CvImport } from "@/modules/onboarding/hooks/use-cv-import"
import type { CvImportProposal } from "@/modules/professional-profile/@types"
import { CV_SECTION_ICONS } from "@/modules/onboarding/ui/components/cv-section-icon"
import { AgentAvatar, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"
import { LinkKindIcon } from "@/modules/onboarding/ui/components/link-kind-icon"
import { useMonthLabel } from "@/modules/onboarding/ui/components/profile-format"

type CvImportReviewProps = {
  cvImport: CvImport
  agent: DescribeAgent
  disabled: boolean
}

type ItemText = { title: string; meta: string; body: string | null }

const CHIP_SECTIONS: readonly CvReviewSection[] = ["skills", "languages"]

function useItemText(proposal: CvImportProposal) {
  const t = useTranslations("onboarding.profile")
  const monthLabel = useMonthLabel()
  const period = (start: string, end: string, current = false) => {
    const to = current ? t("experience.present") : monthLabel(end)
    if (!start && !to) return ""
    return `${monthLabel(start) || "…"} – ${to || "…"}`
  }
  const years = (start: string, end: string) => [start, end].filter(Boolean).join(" – ")

  return (item: CvReviewItem): ItemText => {
    switch (item.section) {
      case "profile":
        return item.field === "headline"
          ? { title: proposal.headline, meta: t("headline.label"), body: null }
          : { title: t("summary.label"), meta: "", body: proposal.summary }
      case "experiences": {
        const entry = proposal.experiences[item.index]
        return {
          title: entry.title,
          meta: [entry.organization, entry.location, period(entry.startMonth, entry.endMonth, entry.current)]
            .filter(Boolean)
            .join(" · "),
          body: entry.summary || null,
        }
      }
      case "education": {
        const entry = proposal.education[item.index]
        return {
          title: entry.qualification,
          meta: [entry.institution, entry.fieldOfStudy, years(entry.startYear, entry.endYear)].filter(Boolean).join(" · "),
          body: null,
        }
      }
      case "skills":
        return { title: proposal.skills[item.index], meta: "", body: null }
      case "projects": {
        const project = proposal.projects[item.index]
        return {
          title: project.name,
          meta: [project.role, period(project.startMonth, project.endMonth), project.skills.join(", ")]
            .filter(Boolean)
            .join(" · "),
          body: project.summary || null,
        }
      }
      case "languages": {
        const language = proposal.languages[item.index]
        return {
          title: language.name,
          meta: language.level ? t(`languages.levels.${language.level}`) : "",
          body: null,
        }
      }
      case "certifications": {
        const certification = proposal.certifications[item.index]
        return {
          title: certification.name,
          meta: [certification.issuer, monthLabel(certification.issueMonth)].filter(Boolean).join(" · "),
          body: null,
        }
      }
      case "links":
        return { title: proposal.links[item.index].url.replace(/^https?:\/\//u, ""), meta: "", body: null }
    }
  }
}

export function CvImportReview({ cvImport, agent, disabled }: CvImportReviewProps) {
  const t = useTranslations("onboarding.profile.cvImport")
  const proposal = cvImport.job?.proposal
  const textOf = useItemText(proposal as CvImportProposal)
  const [collapsed, setCollapsed] = useState<ReadonlySet<CvReviewSection>>(new Set())
  if (!proposal || !cvImport.job) return null

  const groups = CV_REVIEW_SECTIONS.map((section) => ({
    section,
    items: cvImport.items.filter((item) => item.section === section),
  })).filter((group) => group.items.length > 0)
  const failedSections = Object.values(cvImport.job.sections).filter((progress) => progress.state === "failed").length
  const busy = cvImport.isClosing || disabled

  const toggleCollapsed = (section: CvReviewSection) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(section)) next.delete(section)
      else next.add(section)
      return next
    })

  return (
    <section
      aria-labelledby="cv-import-review-title"
      className="overflow-hidden rounded-md border bg-background shadow-xs animate-in fade-in-0 slide-in-from-top-1 duration-300"
    >
      <header className="flex items-start gap-3 border-b bg-muted/20 px-4 py-3.5">
        <AgentAvatar agent={agent} size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id="cv-import-review-title" className="text-sm font-medium text-pretty">
            {t("review.title", { name: agent.name, count: cvImport.items.length, file: cvImport.job.fileName })}
          </h3>
          <p className="text-xs text-pretty text-muted-foreground">{t("review.description")}</p>
          {failedSections > 0 ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
              <TriangleAlertIcon aria-hidden="true" className="size-3 shrink-0" />
              {t("review.partial", { count: failedSections })}
            </p>
          ) : null}
        </div>
      </header>

      <div className="max-h-[32rem] divide-y overflow-y-auto overscroll-contain">
        {groups.map(({ section, items }) => {
          const Icon = CV_SECTION_ICONS[section]
          const selectable = items.filter(isSelectable)
          const chosen = selectable.filter((item) => cvImport.selected.has(item.key)).length
          const all = selectable.length > 0 && chosen === selectable.length
          const isCollapsed = collapsed.has(section)
          const groupId = `cv-review-${section}`
          return (
            <div key={section} role="group" aria-labelledby={`${groupId}-label`}>
              <div className="sticky top-0 z-10 flex items-center gap-2.5 bg-background/95 px-4 py-2 backdrop-blur-sm">
                <Checkbox
                  aria-label={t("review.selectSection", { section: t(`sections.${section}`) })}
                  checked={all}
                  indeterminate={chosen > 0 && !all}
                  disabled={selectable.length === 0 || busy}
                  onCheckedChange={(checked) => cvImport.setSection(section, checked === true)}
                />
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  aria-controls={groupId}
                  onClick={() => toggleCollapsed(section)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <Icon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <span id={`${groupId}-label`} className="truncate text-[13px] font-medium">
                    {t(`sections.${section}`)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t("review.selectedOf", { selected: chosen, total: items.length })}
                  </span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn(
                      "ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
                      isCollapsed && "-rotate-90",
                    )}
                  />
                </button>
              </div>
              {isCollapsed ? null : CHIP_SECTIONS.includes(section) || section === "links" ? (
                <ul id={groupId} className="flex flex-wrap gap-1.5 px-4 pt-0.5 pb-3 pl-10">
                  {items.map((item) => (
                    <ReviewChip
                      key={item.key}
                      item={item}
                      text={textOf(item)}
                      selected={cvImport.selected.has(item.key)}
                      disabled={busy}
                      onToggle={() => cvImport.toggle(item)}
                      icon={section === "links" ? <LinkKindIcon kind={proposal.links[item.index].kind} /> : null}
                    />
                  ))}
                </ul>
              ) : (
                <ul id={groupId} className="flex flex-col pb-2">
                  {items.map((item) => (
                    <ReviewRow
                      key={item.key}
                      item={item}
                      text={textOf(item)}
                      selected={cvImport.selected.has(item.key)}
                      disabled={busy}
                      onToggle={() => cvImport.toggle(item)}
                    />
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>

      <footer className="flex flex-wrap items-center gap-2 border-t bg-muted/20 px-4 py-3">
        <p className="mr-auto text-xs text-pretty text-muted-foreground">{t("review.footnote")}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-md text-muted-foreground"
          disabled={busy}
          onClick={cvImport.discard}
        >
          {t("review.discard")}
        </Button>
        <Button
          type="button"
          size="sm"
          className="rounded-md"
          disabled={busy || cvImport.selectedCount === 0}
          aria-busy={cvImport.isClosing}
          onClick={cvImport.apply}
        >
          {cvImport.isClosing ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          {t("review.apply", { count: cvImport.selectedCount })}
        </Button>
      </footer>
    </section>
  )
}

type ReviewItemProps = {
  item: CvReviewItem
  text: ItemText
  selected: boolean
  disabled: boolean
  onToggle: () => void
}

function StatusNote({ item }: { item: CvReviewItem }) {
  const t = useTranslations("onboarding.profile.cvImport.review")
  if (item.status === "duplicate") return <span className="text-muted-foreground">{t("status.duplicate")}</span>
  if (item.status === "over_limit") return <span className="text-muted-foreground">{t("status.over_limit")}</span>
  if (item.status === "replaces") return <span className="text-amber-700 dark:text-amber-400">{t("status.replaces")}</span>
  if (item.missing.length === 0) return null
  return (
    <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
      <TriangleAlertIcon aria-hidden="true" className="size-3 shrink-0" />
      {t("missing", { fields: item.missing.map((field) => t(`missingFields.${field}`)).join(", ") })}
    </span>
  )
}

function ReviewRow({ item, text, selected, disabled, onToggle }: ReviewItemProps) {
  const selectable = isSelectable(item)
  const id = `cv-review-item-${item.key.replace(":", "-")}`
  return (
    <li>
      <label
        htmlFor={id}
        className={cn(
          "group/row flex cursor-pointer items-start gap-2.5 px-4 py-2 transition-colors hover:bg-muted/40",
          !selectable && "cursor-default opacity-55 hover:bg-transparent",
        )}
      >
        <Checkbox
          id={id}
          className="mt-0.5"
          checked={selected && selectable}
          disabled={!selectable || disabled}
          onCheckedChange={onToggle}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("text-sm font-medium text-pretty", !selectable && "line-through decoration-muted-foreground/50")}>
            {text.title}
          </span>
          {text.meta ? <span className="text-xs text-muted-foreground">{text.meta}</span> : null}
          {text.body ? (
            <span className="line-clamp-3 text-xs leading-5 whitespace-pre-line text-muted-foreground/90">{text.body}</span>
          ) : null}
          <span className="text-xs">
            <StatusNote item={item} />
          </span>
        </span>
      </label>
    </li>
  )
}

function ReviewChip({ item, text, selected, disabled, onToggle, icon }: ReviewItemProps & { icon: React.ReactNode }) {
  const t = useTranslations("onboarding.profile.cvImport.review")
  const selectable = isSelectable(item)
  const on = selected && selectable
  const note = item.status === "duplicate" ? t("status.duplicate") : item.status === "over_limit" ? t("status.over_limit") : null
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        disabled={!selectable || disabled}
        title={note ?? undefined}
        onClick={onToggle}
        className={cn(
          "inline-flex h-7 max-w-72 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium outline-none transition-[background-color,border-color,color] duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3 [&_svg]:shrink-0",
          on
            ? "border-(--persona-accent)/40 bg-(--persona-accent)/10 text-foreground"
            : "bg-background text-muted-foreground hover:bg-muted",
          !selectable && "line-through opacity-55",
        )}
      >
        {on ? <CheckIcon aria-hidden="true" className="text-(--persona-accent)" /> : icon}
        <span className="truncate">{text.title}</span>
        {text.meta ? <span className="font-normal text-muted-foreground">· {text.meta}</span> : null}
        {note ? <span className="sr-only">{note}</span> : null}
      </button>
    </li>
  )
}
