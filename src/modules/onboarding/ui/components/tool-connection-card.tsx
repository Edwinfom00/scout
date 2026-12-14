"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  Clock3Icon,
  EyeIcon,
  RefreshCwIcon,
  SendIcon,
  SparklesIcon,
  UnplugIcon,
} from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Spinner } from "@/components/ui/spinner"
import { useComposioConnection } from "@/hooks/use-composio-connection"
import { cn } from "@/lib/utils"
import type { ConnectionAccess } from "@/modules/connections/@types"
import type { ToolConnectionView } from "@/modules/onboarding/@types"
import type { ToolConnectionsController } from "@/modules/onboarding/hooks/use-tool-connections"
import { formatList } from "@/modules/onboarding/ui/components/career-objectives-format"
import { ProfileEntryDialog } from "@/modules/onboarding/ui/components/profile-entry-dialog"
import { toolDisplayState, type ToolDisplayState } from "@/modules/onboarding/ui/components/tool-connection-state"
import { ToolLogo } from "@/components/shared/tool-logo"
import { useToolCopy } from "@/modules/onboarding/ui/components/tool-presentation"

type ToolConnectionCardProps = {
  tool: ToolConnectionView
  agentName: string
  controller: ToolConnectionsController
  open: boolean
  onOpenChange: (open: boolean) => void
  returnTo?: string
}

const ACCESS_ICONS: Record<ConnectionAccess, typeof EyeIcon> = { read: EyeIcon, act: SendIcon }

const STATE_PILL: Record<ToolDisplayState, string> = {
  open: "border-dashed text-muted-foreground",
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  connected: "border-(--persona-accent)/40 bg-(--persona-accent)/10 text-(--persona-accent)",
  lost: "border-destructive/40 bg-destructive/10 text-destructive",
  deferred: "text-muted-foreground",
  skipped: "text-muted-foreground",
  disconnected: "text-muted-foreground",
}

function StatePill({ state, label }: { state: ToolDisplayState; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium whitespace-nowrap",
        STATE_PILL[state],
      )}
    >
      {state === "connected" ? <CheckIcon aria-hidden="true" className="size-3" /> : null}
      {state === "pending" ? <Spinner aria-hidden="true" className="size-3" /> : null}
      {state === "deferred" ? <Clock3Icon aria-hidden="true" className="size-3" /> : null}
      {state === "lost" ? <CircleAlertIcon aria-hidden="true" className="size-3" /> : null}
      {label}
    </span>
  )
}

export function ToolConnectionCard({ tool, agentName, controller, open, onOpenChange, returnTo }: ToolConnectionCardProps) {
  const t = useTranslations("onboarding.toolConnections")
  const format = useFormatter()
  const locale = useLocale()
  const composio = useComposioConnection(tool.toolkit, { enabled: tool.decision !== null })
  const [access, setAccess] = useState<ConnectionAccess[]>([])
  const [isExpanded, setIsExpanded] = useState(false)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const verifiedFor = useRef<string | null>(null)
  const copy = useToolCopy(agentName)
  const toolName = copy.name(tool)
  const categoryLabel = copy.category(tool)
  const why = copy.why(tool)
  const state = toolDisplayState(tool, composio.status, composio.error)
  const busy = controller.busyToolkit === tool.toolkit || controller.busyToolkit === "all" || composio.isBusy
  const failure = controller.failure?.toolkit === tool.toolkit ? controller.failure.code : composio.error
  const canConnect = controller.available && access.length > 0 && !busy
  const titleId = `tool-dialog-${tool.toolkit}-title`
  const { verify } = controller

  useEffect(() => {
    if (tool.decision !== "authorized" || composio.status !== "connected") return
    const key = `${tool.toolkit}:${tool.decidedAt?.getTime() ?? 0}`
    if (verifiedFor.current === key) return
    verifiedFor.current = key
    void verify(tool.toolkit)
  }, [tool.decision, tool.toolkit, tool.decidedAt, composio.status, verify])

  const toggleAccess = (value: ConnectionAccess, checked: boolean) =>
    setAccess((previous) => (checked ? [...previous, value] : previous.filter((item) => item !== value)))

  const close = () => onOpenChange(false)

  const connect = async () => {
    if (await controller.authorize(tool.toolkit, access)) await composio.connect(returnTo)
  }

  const setAside = async (decision: "deferred" | "skipped") => {
    if (await controller.setAside(tool.toolkit, decision)) close()
  }

  const disconnect = async () => {
    setConfirmDisconnect(false)
    await composio.disconnect()
    await controller.reload(tool.toolkit)
  }

  const checkAgain = async () => {
    await composio.refresh()
    await verify(tool.toolkit)
  }

  const statusLabel = t(`status.${state}`)
  const decidedAt = tool.decidedAt ? format.dateTime(tool.decidedAt, { dateStyle: "medium" }) : null
  const isLive = state === "connected" || state === "lost" || state === "pending"
  const isSetAside = state === "skipped" || state === "disconnected"
  const accessNames = formatList(
    locale,
    tool.access.map((value) => t(`accessShort.${value}`)),
    "conjunction",
  )
  const subtitle = isLive && tool.access.length > 0 ? t("allowedSummary", { access: accessNames }) : categoryLabel

  return (
    <>
      <button
        type="button"
        data-state={state}
        aria-haspopup="dialog"
        aria-label={t("openTool", { tool: toolName, status: statusLabel })}
        onClick={() => onOpenChange(true)}
        className={cn(
          "relative flex h-full min-h-36 w-full flex-col gap-4 overflow-hidden rounded-md border bg-card p-4 text-left outline-none transition-[border-color,background-color] duration-200 hover:border-(--persona-accent)/40 hover:bg-muted/20 focus-visible:ring-3 focus-visible:ring-ring/50",
          state === "connected" && "border-(--persona-accent)/40 bg-(--persona-accent)/[0.04] hover:bg-(--persona-accent)/[0.07]",
          isSetAside && "bg-muted/30",
        )}
      >
        <span className="flex items-start justify-between gap-2">
          <ToolLogo toolkit={tool.toolkit} logo={tool.catalog?.logo} name={toolName} className={cn(isSetAside && "opacity-60 grayscale")} />
          <StatePill state={state} label={statusLabel} />
        </span>
        <span className="mt-auto flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold tracking-[-0.01em]">{toolName}</span>
            {tool.recommended ? (
              <SparklesIcon aria-label={t("recommended")} className="size-3.5 shrink-0 text-(--persona-accent)" />
            ) : null}
          </span>
          <span className="truncate text-xs text-muted-foreground">{state === "connected" ? categoryLabel : subtitle}</span>
        </span>
        {state === "connected" ? (
          <span className="-mx-4 -mb-4 flex items-center justify-between gap-2 border-t border-dashed border-(--persona-accent)/30 px-4 py-2.5">
            <span className="flex min-w-0 flex-wrap gap-1">
              {tool.access.map((value) => {
                const Icon = ACCESS_ICONS[value]
                return (
                  <span
                    key={value}
                    className="inline-flex h-5 items-center gap-1 rounded-sm bg-(--persona-accent)/10 px-1.5 text-[11px] font-medium text-(--persona-accent)"
                  >
                    <Icon aria-hidden="true" className="size-3" />
                    {t(`accessTitle.${value}`)}
                  </span>
                )
              })}
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-muted-foreground">
              {t("manage")}
              <ChevronRightIcon aria-hidden="true" className="size-3.5" />
            </span>
          </span>
        ) : null}
      </button>

      <ProfileEntryDialog
        open={open}
        title={toolName}
        description={why}
        breadcrumb={t("dialog.breadcrumb")}
        titleFieldId={titleId}
        isExpanded={isExpanded}
        onToggleExpanded={() => setIsExpanded((value) => !value)}
        onRequestClose={close}
        isNew={false}
        isConfirmOpen={false}
        onConfirmOpenChange={() => undefined}
        onSaveDraft={close}
        onDiscard={close}
        busy={busy}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-4 max-sm:px-4 [&>*]:shrink-0">
            <div className="flex items-center gap-3">
              <ToolLogo toolkit={tool.toolkit} logo={tool.catalog?.logo} name={toolName} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h2 id={titleId} tabIndex={-1} className="flex flex-wrap items-center gap-2 text-lg font-semibold outline-none">
                  {toolName}
                  {tool.recommended ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-(--persona-accent)/10 px-1.5 py-0.5 text-[11px] font-medium text-(--persona-accent)">
                      <SparklesIcon aria-hidden="true" className="size-3" />
                      {t("recommended")}
                    </span>
                  ) : null}
                </h2>
                <span className="text-xs text-muted-foreground">{categoryLabel}</span>
              </div>
              <StatePill state={state} label={statusLabel} />
            </div>

            <p className="text-sm text-pretty text-muted-foreground">{why}</p>

            {state === "connected" ? (
              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-muted-foreground">{t("allowedLegend", { name: agentName })}</p>
                <ul className="flex flex-col gap-2">
                  {tool.access.map((value) => {
                    const Icon = ACCESS_ICONS[value]
                    return (
                      <li key={value} className="flex items-start gap-3 rounded-md border bg-muted/20 p-3 text-sm">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm bg-(--persona-accent)/12 text-(--persona-accent)">
                          <Icon aria-hidden="true" className="size-3" />
                        </span>
                        <span className="text-pretty">{copy.access(tool, value)}</span>
                      </li>
                    )
                  })}
                </ul>
                {decidedAt ? <p className="text-xs text-muted-foreground">{t("connectedOn", { date: decidedAt })}</p> : null}
              </div>
            ) : null}

            {state === "lost" ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-pretty">
                {t("lostNote", { tool: toolName })}
              </p>
            ) : null}

            {state === "pending" ? <p className="text-sm text-pretty">{t("pendingNote", { tool: toolName })}</p> : null}

            {!isLive ? (
              <fieldset className="flex min-w-0 flex-col gap-2">
                <legend className="mb-2 text-xs font-medium text-muted-foreground">{t("accessLegend", { name: agentName })}</legend>
                {tool.offeredAccess.map((value) => {
                  const Icon = ACCESS_ICONS[value]
                  const id = `tool-${tool.toolkit}-${value}`
                  const checked = access.includes(value)
                  return (
                    <label
                      key={value}
                      htmlFor={id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors",
                        checked ? "border-(--persona-accent)/50 bg-(--persona-accent)/[0.06]" : "hover:bg-muted/40",
                        !controller.available && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <Checkbox
                        id={id}
                        checked={checked}
                        disabled={busy || !controller.available}
                        onCheckedChange={(next) => toggleAccess(value, next === true)}
                        className="mt-0.5"
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-center gap-1.5 text-sm font-medium">
                          <Icon aria-hidden="true" className="size-3.5 text-muted-foreground" />
                          {t(`accessTitle.${value}`)}
                        </span>
                        <span className="text-sm text-pretty text-muted-foreground">{copy.access(tool, value)}</span>
                      </span>
                    </label>
                  )
                })}
                <p className="text-xs text-pretty text-muted-foreground">
                  {controller.available ? t("accessHint") : t("unavailable.description")}
                </p>
                {tool.decision && decidedAt ? (
                  <p className="text-xs text-muted-foreground">{t("decidedOn", { status: statusLabel, date: decidedAt })}</p>
                ) : null}
              </fieldset>
            ) : null}

            {failure && failure !== "connections_unavailable" ? (
              <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t(`errors.${failure}`, { tool: toolName })}
              </p>
            ) : null}
          </div>

          <div className="flex flex-row items-center gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {!isLive ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mr-auto rounded-md text-muted-foreground"
                  disabled={busy || tool.decision === "skipped"}
                  onClick={() => void setAside("skipped")}
                >
                  {t("actions.skip")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-md"
                  disabled={busy || tool.decision === "deferred"}
                  onClick={() => void setAside("deferred")}
                >
                  <Clock3Icon data-icon="inline-start" />
                  {t("actions.later")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-md max-sm:h-9 max-sm:px-4"
                  disabled={!canConnect}
                  aria-busy={busy}
                  onClick={() => void connect()}
                >
                  {busy ? <Spinner data-icon="inline-start" /> : <ArrowUpRightIcon data-icon="inline-start" />}
                  {busy ? t("actions.connecting", { tool: toolName }) : t("actions.connect", { tool: toolName })}
                </Button>
              </>
            ) : null}

            {state === "pending" ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mr-auto rounded-md text-muted-foreground"
                  disabled={busy}
                  onClick={() => void setAside("deferred")}
                >
                  {t("actions.later")}
                </Button>
                <Button type="button" variant="outline" size="sm" className="rounded-md" disabled={busy} onClick={() => void checkAgain()}>
                  {busy ? <Spinner data-icon="inline-start" /> : <RefreshCwIcon data-icon="inline-start" />}
                  {t("actions.checkAgain")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-md max-sm:h-9 max-sm:px-4"
                  disabled={busy || !controller.available}
                  onClick={() => void composio.connect(returnTo)}
                >
                  <ArrowUpRightIcon data-icon="inline-start" />
                  {t("actions.finish", { tool: toolName })}
                </Button>
              </>
            ) : null}

            {state === "connected" || state === "lost" ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mr-auto rounded-md text-muted-foreground hover:text-destructive"
                  disabled={busy}
                  onClick={() => setConfirmDisconnect(true)}
                >
                  <UnplugIcon data-icon="inline-start" />
                  {t("actions.disconnect")}
                </Button>
                <Button type="button" size="sm" className="rounded-md max-sm:h-9 max-sm:px-4" onClick={close}>
                  {t("dialog.close")}
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </ProfileEntryDialog>

      <AlertDialog open={confirmDisconnect} onOpenChange={setConfirmDisconnect}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("disconnectDialog.title", { tool: toolName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("disconnectDialog.description", { tool: toolName, name: agentName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="rounded-b-md">
            <AlertDialogCancel className="rounded-md">{t("disconnectDialog.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" className="rounded-md" onClick={() => void disconnect()}>
              {t("disconnectDialog.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
