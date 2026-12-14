"use client"

import { CheckIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { PolicyBlock, PolicyDocument, PolicySectionKey } from "@/modules/delegation/@types"
import { POLICY_MATERIAL_SECTIONS } from "@/modules/delegation/constants/policy"
import { READER_ABOUT_ANCHOR } from "@/modules/onboarding/hooks/use-document-reader"

type PolicyReaderProps = {
  document: PolicyDocument
  version: number
  fingerprint: string
  read: ReadonlySet<string>
  active: string
  onNavigate: (key: string) => void
  scrollerRef: (element: HTMLDivElement | null) => void
}

const NAV_ITEM_CLASS =
  "flex w-full items-center gap-2 border-l-2 py-1.5 pr-2 pl-3 text-left text-[13px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function isKeySection(key: PolicySectionKey) {
  return (POLICY_MATERIAL_SECTIONS as readonly string[]).includes(key)
}

function sectionNumber(value: number) {
  return String(value).padStart(2, "0")
}

function PolicyBlockView({ block, rulesLabel }: { block: PolicyBlock; rulesLabel: string }) {
  if (block.kind === "paragraph") {
    return <p className="text-[15px] leading-7 text-pretty text-foreground/90">{block.text}</p>
  }
  if (block.kind === "facts") {
    return (
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-md border bg-muted/25 p-4 sm:grid-cols-[minmax(0,11rem)_1fr]">
        {block.items.map((item) => (
          <div key={item.label} className="contents">
            <dt className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase sm:pt-0.5">{item.label}</dt>
            <dd className="-mt-2 text-sm leading-6 text-pretty wrap-break-word sm:mt-0">{item.value}</dd>
          </div>
        ))}
      </dl>
    )
  }
  if (block.kind === "rules") {
    return (
      <ol aria-label={rulesLabel} className="flex flex-col divide-y rounded-md border">
        {block.items.map((item) => (
          <li key={item.id} className="flex gap-3 px-4 py-3">
            <span className="w-9 shrink-0 pt-0.5 font-mono text-xs text-(--persona-accent) tabular-nums">{item.id}</span>
            <span className="text-sm leading-6 text-pretty">{item.text}</span>
          </li>
        ))}
      </ol>
    )
  }
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full min-w-lg border-collapse text-left text-sm">
        <thead className="bg-muted/30">
          <tr>
            {block.header.map((cell) => (
              <th key={cell} scope="col" className="px-3 py-2 font-mono text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={cn("px-3 py-2.5 leading-6 text-pretty", cellIndex === 0 && "font-medium")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PolicyReader({ document, version, fingerprint, read, active, onNavigate, scrollerRef }: PolicyReaderProps) {
  const t = useTranslations("onboarding.autonomy.policy")
  const total = document.sections.length
  const readCount = document.sections.filter((section) => read.has(section.key)).length
  const percent = Math.round((readCount / total) * 100)
  const progressLabel = t("reader.progress", { read: readCount, total })

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <nav aria-label={t("reader.contents")} className="hidden lg:flex lg:flex-col lg:gap-3">
        <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{t("reader.contents")}</p>
        <ol className="flex flex-col">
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
              <span className="truncate">{t("reader.about")}</span>
            </button>
          </li>
          {document.sections.map((section) => {
            const isRead = read.has(section.key)
            const isActive = active === section.key
            return (
              <li key={section.key}>
                <button
                  type="button"
                  onClick={() => onNavigate(section.key)}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    NAV_ITEM_CLASS,
                    isActive
                      ? "border-(--persona-accent) font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {sectionNumber(section.number)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{t(`sections.${section.key}`)}</span>
                  {isRead ? (
                    <CheckIcon aria-hidden="true" className="size-3.5 shrink-0 text-(--persona-accent)" />
                  ) : isKeySection(section.key) ? (
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500" />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="flex items-center gap-2 border-t pt-3 text-[11px] text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500" />
          {t("reader.key")}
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
          aria-label={t("reader.label")}
          className="relative max-h-[72vh] overflow-y-auto overscroll-contain outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <article className="mx-auto flex max-w-176 flex-col gap-12 px-5 py-8 sm:px-10 sm:py-12">
            <header className="flex flex-col gap-3 border-b pb-8">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">Scout</p>
              <h3 className="text-3xl font-semibold tracking-[-0.02em]">{document.title}</h3>
              <p className="font-mono text-xs break-all text-muted-foreground">
                {t("meta.version", { version })} · {fingerprint}
              </p>
            </header>

            <section data-reader-section={READER_ABOUT_ANCHOR} tabIndex={-1} className="flex flex-col gap-4 outline-none">
              <h4 className="text-lg font-semibold">{t("reader.about")}</h4>
              {document.preamble.map((block, index) => (
                <PolicyBlockView key={index} block={block} rulesLabel={t("reader.rulesLabel")} />
              ))}
            </section>

            {document.sections.map((section) => (
              <section
                key={section.key}
                data-reader-section={section.key}
                tabIndex={-1}
                aria-labelledby={`policy-section-${section.key}`}
                className="flex flex-col gap-5 outline-none"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 min-w-8 items-center justify-center rounded-md border px-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {sectionNumber(section.number)}
                    </span>
                    {isKeySection(section.key) ? (
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        {t("reader.key")}
                      </span>
                    ) : null}
                  </div>
                  <h4 id={`policy-section-${section.key}`} className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">
                    {section.title}
                  </h4>
                  <p className="text-sm text-pretty text-muted-foreground">{section.summary}</p>
                </div>
                {section.blocks.map((block, index) => (
                  <PolicyBlockView key={index} block={block} rulesLabel={t("reader.rulesLabel")} />
                ))}
                <span data-reader-end={section.key} aria-hidden="true" className="block h-px" />
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  )
}
