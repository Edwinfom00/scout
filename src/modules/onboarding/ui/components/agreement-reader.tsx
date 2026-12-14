"use client"

import { CheckIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { BaseNoticeDocument } from "@/modules/onboarding/@types"
import { READER_ABOUT_ANCHOR } from "@/modules/onboarding/hooks/use-document-reader"
import { NoticeBlock } from "@/modules/onboarding/ui/components/notice-block"

type AgreementReaderProps = {
  document: BaseNoticeDocument
  read: ReadonlySet<string>
  active: string
  onNavigate: (key: string) => void
  scrollerRef: (element: HTMLDivElement | null) => void
}

const NAV_ITEM_CLASS =
  "flex w-full items-center gap-2 border-l-2 py-1.5 pr-2 pl-3 text-left text-[13px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

export function agreementSectionNumber(index: number) {
  return String(index + 1).padStart(2, "0")
}

export function AgreementReader({ document, read, active, onNavigate, scrollerRef }: AgreementReaderProps) {
  const t = useTranslations("onboarding.agreement.reader")
  const locale = useLocale()
  const keySections = new Set(document.requiredAcknowledgements)
  const total = document.sections.length
  const readCount = document.sections.filter((section) => read.has(section.id)).length
  const percent = Math.round((readCount / total) * 100)
  const progressLabel = t("progress", { read: readCount, total })

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label={t("contents")} className="hidden lg:flex lg:flex-col lg:gap-3">
        <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{t("contents")}</p>
        <ol className="flex max-h-[68vh] flex-col overflow-y-auto overscroll-contain">
          <li>
            <button
              type="button"
              onClick={() => onNavigate(READER_ABOUT_ANCHOR)}
              aria-current={active === READER_ABOUT_ANCHOR ? "location" : undefined}
              className={cn(
                NAV_ITEM_CLASS,
                active === READER_ABOUT_ANCHOR
                  ? "border-(--persona-accent) font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground">00</span>
              <span className="truncate">{t("about")}</span>
            </button>
          </li>
          {document.sections.map((section, index) => {
            const isRead = read.has(section.id)
            const isActive = active === section.id
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(section.id)}
                  aria-current={isActive ? "location" : undefined}
                  title={section.title}
                  className={cn(
                    NAV_ITEM_CLASS,
                    isActive
                      ? "border-(--persona-accent) font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {agreementSectionNumber(index)}
                  </span>
                  <span lang={document.language} className="min-w-0 flex-1 truncate">
                    {section.title}
                  </span>
                  {isRead ? (
                    <CheckIcon aria-hidden="true" className="size-3.5 shrink-0 text-(--persona-accent)" />
                  ) : keySections.has(section.id) ? (
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500" />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="flex items-center gap-2 border-t pt-3 text-[11px] text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500" />
          {t("key")}
        </p>
      </nav>

      <div className="flex min-w-0 flex-col overflow-hidden rounded-md border">
        <div className="flex items-center gap-3 border-b bg-muted/20 px-4 py-2.5">
          <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {progressLabel}
          </span>
          <div
            role="progressbar"
            aria-label={progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1 flex-1 overflow-hidden bg-muted"
          >
            <div
              className="h-full bg-(--persona-accent) transition-[width] duration-500 motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div
          ref={scrollerRef}
          tabIndex={0}
          role="region"
          aria-label={t("label")}
          className="relative max-h-[72vh] overflow-y-auto overscroll-contain outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <article lang={document.language} className="mx-auto flex max-w-176 flex-col gap-12 px-5 py-8 sm:px-10 sm:py-12">
            <header className="flex flex-col gap-3 border-b pb-8">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Scout</p>
              <h3 className="text-3xl font-semibold tracking-[-0.02em] text-balance">{document.title}</h3>
              <p className="font-mono text-xs break-all text-muted-foreground">
                {document.version} · {document.contentHash}
              </p>
            </header>

            <section data-reader-section={READER_ABOUT_ANCHOR} tabIndex={-1} className="flex flex-col gap-4 outline-none">
              <h4 lang={locale} className="text-lg font-semibold">
                {t("about")}
              </h4>
              {document.preamble.map((block, index) => (
                <NoticeBlock key={index} block={block} />
              ))}
            </section>

            {document.sections.map((section, index) => (
              <section
                key={section.id}
                data-reader-section={section.id}
                tabIndex={-1}
                aria-labelledby={`agreement-section-${section.id}`}
                className="flex flex-col gap-4 outline-none"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 min-w-8 items-center justify-center rounded-md border px-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {agreementSectionNumber(index)}
                    </span>
                    {keySections.has(section.id) ? (
                      <span lang={locale} className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        {t("key")}
                      </span>
                    ) : null}
                  </div>
                  <h4
                    id={`agreement-section-${section.id}`}
                    className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance"
                  >
                    {section.title}
                  </h4>
                </div>
                {section.blocks.map((block, blockIndex) => (
                  <NoticeBlock key={blockIndex} block={block} />
                ))}
                <span data-reader-end={section.id} aria-hidden="true" className="block h-px" />
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  )
}
