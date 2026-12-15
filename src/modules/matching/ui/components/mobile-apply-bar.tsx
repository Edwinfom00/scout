"use client"

import { ExternalLinkIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function MobileApplyBar({
  targetId,
  title,
  organization,
  applicationUrl,
}: {
  targetId: string
  title: string
  organization: string
  applicationUrl: string
}) {
  const t = useTranslations("matching.actions")
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const target = document.getElementById(targetId)
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [targetId])

  return (
    <div
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t bg-background/95 backdrop-blur transition-all duration-200 md:bottom-0 lg:hidden",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{organization}</p>
        </div>
        <Button
          className="h-10 shrink-0 rounded-md px-4"
          nativeButton={false}
          render={<a href={applicationUrl} target="_blank" rel="noopener noreferrer nofollow" />}
        >
          {t("applyShort")}
          <ExternalLinkIcon data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </div>
  )
}
