"use client"

import { useEffect, useState } from "react"
import { PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSearchParams } from "next/navigation"
import { ToolLogo } from "@/components/shared/tool-logo"
import { usePathname, useRouter } from "@/i18n/navigation"
import type { OverviewConnections, OverviewTool } from "@/modules/workspace/@types"
import { OVERVIEW_TOOLS_PARAM } from "@/modules/workspace/constants/overview"
import { OverviewToolsDialog } from "@/modules/workspace/ui/components/overview-tools-dialog"

type OverviewToolsCardProps = {
  tools: readonly OverviewTool[]
  connections: OverviewConnections | null
}

export function OverviewToolsCard({ tools, connections }: OverviewToolsCardProps) {
  const t = useTranslations("workspace.overview.aside")
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(() => searchParams.get(OVERVIEW_TOOLS_PARAM.key) === OVERVIEW_TOOLS_PARAM.value)
  const returnTo = `${pathname}?${OVERVIEW_TOOLS_PARAM.key}=${OVERVIEW_TOOLS_PARAM.value}`

  useEffect(() => {
    if (searchParams.has(OVERVIEW_TOOLS_PARAM.key)) window.history.replaceState(null, "", window.location.pathname)
  }, [searchParams])

  const close = () => {
    setOpen(false)
    router.refresh()
  }

  return (
    <section aria-labelledby="overview-tools" className="rounded-md bg-card p-4 ring-1 ring-foreground/10">
      <h2 id="overview-tools" className="text-sm font-semibold text-foreground">
        {t("toolsTitle")}
      </h2>
      {tools.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">{t("toolsEmpty")}</p> : null}
      <ul className="mt-3 flex flex-col gap-3">
        {tools.map((tool) => (
          <li key={tool.toolkit} className="flex items-center gap-3">
            <ToolLogo toolkit={tool.toolkit} name={tool.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{tool.name}</p>
              <p className="text-xs text-muted-foreground">{tool.access.map((access) => t(`access.${access}`)).join(" · ")}</p>
            </div>
          </li>
        ))}
        {connections ? (
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className="group flex w-full cursor-pointer items-center gap-3 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-dashed border-brand/40 bg-brand/10 text-brand transition-colors group-hover:bg-brand/15">
                <PlusIcon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-brand">
                  {tools.length > 0 ? t("connect.more") : t("connect.first")}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{t("connect.hint")}</span>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
      {connections ? <OverviewToolsDialog connections={connections} open={open} onClose={close} returnTo={returnTo} /> : null}
    </section>
  )
}
