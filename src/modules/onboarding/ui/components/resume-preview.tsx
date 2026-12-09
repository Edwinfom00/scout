"use client"

import { useState } from "react"
import { ExternalLinkIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ResumeVersionView } from "@/modules/resume/@types"
import { RESUME_ROUTES } from "@/modules/resume/constants/resume"

export function ResumePreview({ version }: { version: ResumeVersionView | null }) {
  const t = useTranslations("onboarding.resume.preview")
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const src = version === null ? null : RESUME_ROUTES.preview(version.id)
  const loaded = version !== null && loadedId === version.id

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <div className="relative aspect-[1/1.32] w-full overflow-hidden rounded-md border bg-muted/30 shadow-xs">
        {src === null || !loaded ? <Skeleton aria-hidden="true" className="absolute inset-3 rounded-sm" /> : null}
        {src !== null && version !== null ? (
          <iframe
            key={version.id}
            src={`${src}#view=FitH&toolbar=0`}
            title={t("title", { version: version.version })}
            onLoad={() => setLoadedId(version.id)}
            className={cn("absolute inset-0 size-full bg-white transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}
          />
        ) : null}
      </div>
      <figcaption className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite">{version === null ? t("loading") : t("caption", { version: version.version })}</span>
        {src !== null ? (
          <Button
            variant="link"
            size="xs"
            className="h-auto p-0 text-xs"
            nativeButton={false}
            render={<a href={src} target="_blank" rel="noreferrer" />}
          >
            {t("open")}
            <ExternalLinkIcon data-icon="inline-end" />
          </Button>
        ) : null}
      </figcaption>
    </figure>
  )
}
