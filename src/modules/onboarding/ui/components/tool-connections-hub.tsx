"use client"

import Image from "next/image"
import { KeyRoundIcon, ShieldCheckIcon, UnplugIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { ToolConnectionView } from "@/modules/onboarding/@types"
import { toolDisplayState, type ToolConnectionsTally } from "@/modules/onboarding/ui/components/tool-connection-state"
import { ToolLogo } from "@/modules/onboarding/ui/components/tool-logo"
import { toolNameOf } from "@/modules/onboarding/ui/components/tool-presentation"

type ToolConnectionsHubProps = {
  tools: readonly ToolConnectionView[]
  tally: ToolConnectionsTally
  agentName: string
  avatarImage: string | null
  onSelect: (tool: ToolConnectionView) => void
  children?: React.ReactNode
}

type LinkTone = "connected" | "pending" | "deferred" | "quiet" | "open"

function linkTone(tool: ToolConnectionView): LinkTone {
  if (tool.decision === "connected") return "connected"
  if (tool.decision === "authorized") return "pending"
  if (tool.decision === "deferred") return "deferred"
  if (tool.decision === null) return "open"
  return "quiet"
}

const LINK_CLASSES: Record<LinkTone, string> = {
  connected: "border-t-2 border-solid border-(--persona-accent)",
  pending: "border-t-2 border-dashed border-amber-500",
  deferred: "border-t border-dotted border-muted-foreground/60",
  open: "border-t border-dashed border-border",
  quiet: "border-t border-solid border-border/60",
}

const NODE_CLASSES: Record<LinkTone, string> = {
  connected: "border-(--persona-accent)",
  pending: "border-amber-500",
  deferred: "border-border",
  open: "border-border",
  quiet: "border-transparent opacity-45 grayscale",
}

function Stat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className={cn("font-mono text-lg leading-none font-semibold tabular-nums", accent && "text-(--persona-accent)")}>
        {value}
      </span>
      <span className="mt-1 text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

export function ToolConnectionsHub({ tools, tally, agentName, avatarImage, onSelect, children }: ToolConnectionsHubProps) {
  const t = useTranslations("onboarding.toolConnections")

  return (
    <div className="flex flex-col gap-5 rounded-md border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-(--persona-accent) bg-card">
            {avatarImage ? (
              <Image src={avatarImage} alt="" width={48} height={48} unoptimized className="size-12" />
            ) : (
              <span className="text-base font-semibold text-(--persona-accent)">{agentName.slice(0, 1)}</span>
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-sm font-semibold">{t("hub.title", { name: agentName })}</p>
            <p className="text-xs text-muted-foreground">{t("hub.progress", { decided: tally.decided, total: tally.total })}</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <Stat value={tally.connected} label={t("hub.connected")} accent />
          <Stat value={tally.deferred} label={t("hub.later")} />
          <Stat value={tally.skipped} label={t("hub.skipped")} />
          <Stat value={tally.open} label={t("hub.open")} />
        </div>

        {children ? <div className="flex flex-col gap-1.5 lg:w-60">{children}</div> : null}
      </div>

      <ol aria-label={t("hub.railLabel")} className="flex items-center overflow-x-auto pb-1">
        {tools.map((tool) => {
          const tone = linkTone(tool)
          const name = toolNameOf(tool)
          return (
            <li key={tool.toolkit} className="flex min-w-12 flex-1 items-center">
              <span aria-hidden="true" className={cn("mx-1 min-w-3 flex-1 transition-colors duration-500", LINK_CLASSES[tone])} />
              <button
                type="button"
                onClick={() => onSelect(tool)}
                aria-label={t("hub.nodeLabel", { tool: name, status: t(`status.${toolDisplayState(tool, "loading", null)}`) })}
                className={cn(
                  "shrink-0 rounded-md border-2 bg-background p-0.5 outline-none transition-[border-color,opacity] duration-300 focus-visible:ring-3 focus-visible:ring-ring/50",
                  NODE_CLASSES[tone],
                )}
              >
                <ToolLogo toolkit={tool.toolkit} logo={tool.catalog?.logo} name={name} size="sm" className="border-0" />
              </button>
            </li>
          )
        })}
      </ol>

      <ul className="grid gap-3 border-t pt-4 text-xs sm:grid-cols-3">
        <li className="flex items-start gap-2">
          <ShieldCheckIcon aria-hidden="true" className="mt-px size-3.5 shrink-0 text-(--persona-accent)" />
          <span className="text-pretty text-muted-foreground">{t("assurances.permission", { name: agentName })}</span>
        </li>
        <li className="flex items-start gap-2">
          <KeyRoundIcon aria-hidden="true" className="mt-px size-3.5 shrink-0 text-(--persona-accent)" />
          <span className="text-pretty text-muted-foreground">{t("assurances.tokens")}</span>
        </li>
        <li className="flex items-start gap-2">
          <UnplugIcon aria-hidden="true" className="mt-px size-3.5 shrink-0 text-(--persona-accent)" />
          <span className="text-pretty text-muted-foreground">{t("assurances.revoke")}</span>
        </li>
      </ul>
    </div>
  )
}
