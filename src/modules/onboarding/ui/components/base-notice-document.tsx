"use client"

import { useEffect, useMemo, useState } from "react"
import { TriangleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { BaseNoticeDocument as BaseNoticeDocumentData } from "@/modules/onboarding/@types"
import { NoticeBlock } from "@/modules/onboarding/ui/components/notice-block"

type BaseNoticeDocumentProps = {
  notice: BaseNoticeDocumentData
  label: string
}

function sectionAnchor(id: string) {
  return `notice-section-${id}`
}

function useActiveSection(sectionIds: readonly string[]) {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? null)

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(sectionAnchor(id)))
      .filter((element): element is HTMLElement => element !== null)

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        const first = visible[0]?.target.getAttribute("data-section-id")
        if (first) setActiveId(first)
      },
      { rootMargin: "-140px 0px -55% 0px" },
    )

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [sectionIds])

  return [activeId, setActiveId] as const
}

export function BaseNoticeDocument({ notice, label }: BaseNoticeDocumentProps) {
  const t = useTranslations("onboarding.notice")
  const sectionIds = useMemo(() => notice.sections.map((section) => section.id), [notice.sections])
  const [activeId, setActiveId] = useActiveSection(sectionIds)

  const goToSection = (id: string) => {
    const target = document.getElementById(sectionAnchor(id))
    if (!target) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
    target.focus({ preventScroll: true })
    setActiveId(id)
  }

  return (
    <section aria-label={label} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">
            {t("version", { version: notice.version })}
          </Badge>
          {notice.isDraft ? (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">{t("draft")}</Badge>
          ) : null}
          <span className="text-xs text-muted-foreground">{t("languageNote")}</span>
        </div>
        {notice.isDraft ? (
          <Alert className="rounded-md border-amber-500/30 bg-amber-500/5">
            <TriangleAlertIcon className="text-amber-600 dark:text-amber-400" />
            <AlertDescription>{t("draftWarning")}</AlertDescription>
          </Alert>
        ) : null}
      </div>
      <nav
        aria-label={t("sectionsLabel")}
        className="sticky top-14 z-1 -mx-5 border-b bg-background/90 px-5 py-3 backdrop-blur sm:-mx-10 sm:px-10 lg:mx-0 lg:px-0"
      >
        <ul className="flex gap-1.5 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
          {notice.sections.map((section, index) => {
            const isActive = section.id === activeId
            return (
              <li key={section.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => goToSection(section.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    isActive
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="font-mono tabular-nums opacity-70">{String(index + 1).padStart(2, "0")}</span>
                  <span lang={notice.language}>{section.title}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
      <article lang={notice.language} className="flex flex-col gap-10">
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-[-0.01em]">{notice.title}</h2>
          {notice.preamble.map((block, index) => (
            <NoticeBlock key={index} block={block} />
          ))}
        </div>
        {notice.sections.map((section, index) => (
          <section
            key={section.id}
            id={sectionAnchor(section.id)}
            data-section-id={section.id}
            tabIndex={-1}
            className="flex scroll-mt-32 flex-col gap-3 outline-none"
          >
            <h3 className="flex items-baseline gap-3 text-base font-semibold tracking-[-0.01em]">
              <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              {section.title}
            </h3>
            {section.blocks.map((block, blockIndex) => (
              <NoticeBlock key={blockIndex} block={block} />
            ))}
          </section>
        ))}
      </article>
    </section>
  )
}
