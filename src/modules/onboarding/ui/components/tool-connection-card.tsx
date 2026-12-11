"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  Clock3Icon,
  EyeIcon,
  RefreshCwIcon,
  SendIcon,
  SparklesIcon,
  UnplugIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { useComposioConnection } from "@/hooks/use-composio-connection";
import { cn } from "@/lib/utils";
import type { ComposioToolkit } from "@/lib/composio/toolkits"
import type { ConnectionAccess } from "@/modules/connections/@types";
import type { ToolConnectionView } from "@/modules/onboarding/@types";
import type { ToolConnectionsController } from "@/modules/onboarding/hooks/use-tool-connections";
import { formatList } from "@/modules/onboarding/ui/components/career-objectives-format";
import {
  TOOL_BRANDS,
  ToolLogo,
} from "@/modules/onboarding/ui/components/tool-logo";
import {
  toolDisplayState,
  type ToolDisplayState,
} from "@/modules/onboarding/ui/components/tool-connection-state";

type ToolConnectionCardProps = {
  tool: ToolConnectionView;
  agentName: string;
  controller: ToolConnectionsController;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function accessCopyKey(toolkit: ComposioToolkit, access: ConnectionAccess) {
  return `tools.${toolkit}.${access}` as `tools.${"gmail"}.${ConnectionAccess}`
}

const ACCESS_ICONS: Record<ConnectionAccess, typeof EyeIcon> = {
  read: EyeIcon,
  act: SendIcon,
};

const STATE_PILL: Record<ToolDisplayState, string> = {
  open: "border-dashed text-muted-foreground",
  pending:
    "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  connected:
    "border-(--persona-accent)/40 bg-(--persona-accent)/10 text-(--persona-accent)",
  lost: "border-destructive/40 bg-destructive/10 text-destructive",
  deferred: "text-muted-foreground",
  skipped: "text-muted-foreground",
  disconnected: "text-muted-foreground",
};

function StatePill({
  state,
  label,
}: {
  state: ToolDisplayState;
  label: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        STATE_PILL[state],
      )}>
      {state === "connected" ? (
        <CheckIcon aria-hidden="true" className="size-3" />
      ) : null}
      {state === "pending" ? (
        <Spinner aria-hidden="true" className="size-3" />
      ) : null}
      {state === "deferred" ? (
        <Clock3Icon aria-hidden="true" className="size-3" />
      ) : null}
      {state === "lost" ? (
        <CircleAlertIcon aria-hidden="true" className="size-3" />
      ) : null}
      {label}
    </span>
  );
}

export function ToolConnectionCard({
  tool,
  agentName,
  controller,
  open,
  onOpenChange,
}: ToolConnectionCardProps) {
  const t = useTranslations("onboarding.toolConnections");
  const format = useFormatter();
  const locale = useLocale();
  const regionId = useId();
  const composio = useComposioConnection(tool.toolkit);
  const [access, setAccess] = useState<ConnectionAccess[]>([]);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const verifiedFor = useRef<string | null>(null);
  const brand = TOOL_BRANDS[tool.toolkit];
  const state = toolDisplayState(tool, composio.status, composio.error);
  const busy =
    controller.busyToolkit === tool.toolkit ||
    controller.busyToolkit === "all" ||
    composio.isBusy;
  const failure =
    controller.failure?.toolkit === tool.toolkit
      ? controller.failure.code
      : composio.error;
  const canConnect = controller.available && access.length > 0 && !busy;
  const { verify } = controller;

  useEffect(() => {
    if (tool.decision !== "authorized" || composio.status !== "connected")
      return;
    const key = `${tool.toolkit}:${tool.decidedAt?.getTime() ?? 0}`;
    if (verifiedFor.current === key) return;
    verifiedFor.current = key;
    void verify(tool.toolkit);
  }, [tool.decision, tool.toolkit, tool.decidedAt, composio.status, verify]);

  const toggleAccess = (value: ConnectionAccess, checked: boolean) =>
    setAccess((previous) =>
      checked
        ? [...previous, value]
        : previous.filter((item) => item !== value),
    );

  const connect = async (chosen: readonly ConnectionAccess[]) => {
    if (await controller.authorize(tool.toolkit, chosen))
      await composio.connect();
  };

  const disconnect = async () => {
    setConfirmDisconnect(false);
    await composio.disconnect();
    await controller.reload(tool.toolkit);
  };

  const checkAgain = async () => {
    await composio.refresh();
    await verify(tool.toolkit);
  };

  const accessNames = formatList(
    locale,
    tool.access.map((value) => t(`accessShort.${value}`)),
    "conjunction",
  );
  const statusLabel = t(`status.${state}`);
  const decidedAt = tool.decidedAt
    ? format.dateTime(tool.decidedAt, { dateStyle: "medium" })
    : null;
  const isLive =
    state === "connected" || state === "lost" || state === "pending";

  return (
    <article
      data-state={state}
      className={cn(
        "group/tool relative overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-200",
        open &&
          "shadow-[0_1px_0_0_var(--border),0_12px_32px_-20px_color-mix(in_oklab,var(--persona-accent)_55%,transparent)]",
        state === "connected" && "border-(--persona-accent)/35",
      )}>
      {state === "connected" ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-(--persona-accent)"
        />
      ) : null}
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => onOpenChange(!open)}
          className="flex w-full items-center gap-4 p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5">
          <ToolLogo toolkit={tool.toolkit} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-base font-semibold tracking-[-0.01em]">
                {brand.name}
              </span>
              {tool.recommended ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-(--persona-accent)/10 px-2 py-0.5 text-[11px] font-medium text-(--persona-accent)">
                  <SparklesIcon aria-hidden="true" className="size-3" />
                  {t("recommended")}
                </span>
              ) : null}
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {isLive && tool.access.length > 0
                ? t("allowedSummary", { access: accessNames })
                : t(`categories.${tool.category}`)}
            </span>
          </span>
          <StatePill state={state} label={statusLabel} />
          <ChevronDownIcon
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>
      </h3>

      <div
        id={regionId}
        role="region"
        aria-label={brand.name}
        hidden={!open}
        className="border-t border-dashed px-4 pt-4 pb-5 sm:px-5">
        <div className="flex flex-col gap-5">
          <p className="text-sm text-pretty text-muted-foreground">
            {t(`tools.${tool.toolkit}.why`, { name: agentName })}
          </p>

          {state === "connected" ? (
            <div className="flex flex-col gap-4">
              <ul className="flex flex-col gap-2">
                {tool.access.map((value) => {
                  const Icon = ACCESS_ICONS[value];
                  return (
                    <li key={value} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-(--persona-accent)/12 text-(--persona-accent)">
                        <Icon aria-hidden="true" className="size-3" />
                      </span>
                      <span>{t(accessCopyKey(tool.toolkit, value))}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {decidedAt ? (
                  <span className="text-xs text-muted-foreground">
                    {t("connectedOn", { date: decidedAt })}
                  </span>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-md text-muted-foreground hover:text-destructive"
                  disabled={busy}
                  onClick={() => setConfirmDisconnect(true)}>
                  <UnplugIcon data-icon="inline-start" />
                  {t("actions.disconnect")}
                </Button>
              </div>
            </div>
          ) : null}

          {state === "lost" ? (
            <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <p className="text-pretty">
                {t("lostNote", { tool: brand.name })}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start rounded-md"
                disabled={busy}
                onClick={() => setConfirmDisconnect(true)}>
                <UnplugIcon data-icon="inline-start" />
                {t("actions.disconnect")}
              </Button>
            </div>
          ) : null}

          {state === "pending" ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-pretty">
                {t("pendingNote", { tool: brand.name })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="rounded-md"
                  disabled={busy || !controller.available}
                  onClick={() => void composio.connect()}>
                  <ArrowUpRightIcon data-icon="inline-start" />
                  {t("actions.finish", { tool: brand.name })}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-md"
                  disabled={busy}
                  onClick={() => void checkAgain()}>
                  {busy ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <RefreshCwIcon data-icon="inline-start" />
                  )}
                  {t("actions.checkAgain")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-md text-muted-foreground"
                  disabled={busy}
                  onClick={() =>
                    void controller.setAside(tool.toolkit, "deferred")
                  }>
                  {t("actions.later")}
                </Button>
              </div>
            </div>
          ) : null}

          {!isLive ? (
            <fieldset className="flex min-w-0 flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">
                {t("accessLegend", { name: agentName })}
              </legend>
              <div className="flex flex-col gap-2">
                {tool.offeredAccess.map((value) => {
                  const Icon = ACCESS_ICONS[value];
                  const id = `${regionId}-${value}`;
                  const checked = access.includes(value);
                  return (
                    <label
                      key={value}
                      htmlFor={id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                        checked
                          ? "border-(--persona-accent)/50 bg-(--persona-accent)/6"
                          : "hover:bg-muted/40",
                        !controller.available &&
                          "cursor-not-allowed opacity-60",
                      )}>
                      <Checkbox
                        id={id}
                        checked={checked}
                        disabled={busy || !controller.available}
                        onCheckedChange={(next) =>
                          toggleAccess(value, next === true)
                        }
                        className="mt-0.5"
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-center gap-1.5 text-sm font-medium">
                          <Icon
                            aria-hidden="true"
                            className="size-3.5 text-muted-foreground"
                          />
                          {t(`accessTitle.${value}`)}
                        </span>
                        <span className="text-sm text-pretty text-muted-foreground">
                          {t(accessCopyKey(tool.toolkit, value))}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-pretty text-muted-foreground">
                {t("accessHint")}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  className="h-9 rounded-md"
                  disabled={!canConnect}
                  aria-busy={busy}
                  onClick={() => void connect(access)}>
                  {busy ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <ArrowUpRightIcon data-icon="inline-start" />
                  )}
                  {busy
                    ? t("actions.connecting", { tool: brand.name })
                    : t("actions.connect", { tool: brand.name })}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-md"
                  disabled={busy || tool.decision === "deferred"}
                  onClick={() =>
                    void controller.setAside(tool.toolkit, "deferred")
                  }>
                  <Clock3Icon data-icon="inline-start" />
                  {t("actions.later")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 rounded-md text-muted-foreground"
                  disabled={busy || tool.decision === "skipped"}
                  onClick={() =>
                    void controller.setAside(tool.toolkit, "skipped")
                  }>
                  {t("actions.skip")}
                </Button>
              </div>
              {tool.decision && decidedAt && !isLive ? (
                <p className="text-xs text-muted-foreground">
                  {t("decidedOn", { status: statusLabel, date: decidedAt })}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          {failure && failure !== "connections_unavailable" ? (
            <p
              role="alert"
              className="flex items-start gap-2 text-sm text-destructive">
              <CircleAlertIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              {t(`errors.${failure}`, { tool: brand.name })}
            </p>
          ) : null}
        </div>
      </div>

      <AlertDialog open={confirmDisconnect} onOpenChange={setConfirmDisconnect}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("disconnectDialog.title", { tool: brand.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("disconnectDialog.description", {
                tool: brand.name,
                name: agentName,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="rounded-b-md">
            <AlertDialogCancel className="rounded-md">
              {t("disconnectDialog.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="rounded-md"
              onClick={() => void disconnect()}>
              {t("disconnectDialog.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
