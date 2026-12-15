"use client"

import { XIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import type { SearchPlanPreview as SearchPlanPreviewData } from "@/modules/matching/@types"
import { useCountryName } from "@/modules/matching/hooks/use-country-name"

function PreviewRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  )
}

export function SearchPlanPreview({ preview, now, onClose }: { preview: SearchPlanPreviewData; now: Date; onClose: () => void }) {
  const t = useTranslations("matching.search.previewPanel")
  const format = useFormatter()
  const countryName = useCountryName()
  const previous = preview.previousCompletedAt ? new Date(preview.previousCompletedAt) : null

  return (
    <section aria-labelledby="search-preview-title" className="flex flex-col gap-3 rounded-md bg-muted/50 p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 id="search-preview-title" className="text-sm font-semibold text-foreground">
          {t("title")}
        </h3>
        <Button type="button" variant="ghost" size="icon-xs" className="rounded-md" aria-label={t("close")} onClick={onClose}>
          <XIcon />
        </Button>
      </div>
      <dl className="flex flex-col gap-2.5">
        <PreviewRow label={t("terms")}>{preview.terms.length > 0 ? preview.terms.join(", ") : t("none")}</PreviewRow>
        <PreviewRow label={t("countries")}>
          {preview.countryCodes.length > 0 ? preview.countryCodes.map(countryName).join(", ") : t("anyCountry")}
        </PreviewRow>
        <PreviewRow label={t("remote")}>{preview.includeRemote ? t("remoteIncluded") : t("remoteExcluded")}</PreviewRow>
        <PreviewRow label={t("excluded")}>
          {preview.excludedOrganizationKeys.length > 0 ? t("excludedCount", { count: preview.excludedOrganizationKeys.length }) : t("none")}
        </PreviewRow>
        <PreviewRow label={t("feedback")}>
          {t("feedbackCounts", { saved: preview.savedCount, dismissed: preview.dismissedCount })}
          {" · "}
          {t("signals", { count: preview.learnedSignals.length })}
        </PreviewRow>
        <PreviewRow label={t("previous")}>
          {previous ? format.relativeTime(previous, now) : t("noPrevious")}
        </PreviewRow>
      </dl>
      {previous ? (
        <p className="text-xs text-muted-foreground">{preview.inputsChangedSinceLastRun ? t("changed") : t("unchanged")}</p>
      ) : null}
    </section>
  )
}
