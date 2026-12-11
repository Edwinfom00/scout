"use client";

import Image from "next/image";
import { KeyRoundIcon, ShieldCheckIcon, UnplugIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { ToolConnectionView } from "@/modules/onboarding/@types";
import { useReducedMotion } from "@/modules/onboarding/hooks/use-reduced-motion";
import {
  toolDisplayState,
  type ToolConnectionsTally,
} from "@/modules/onboarding/ui/components/tool-connection-state";
import {
  TOOL_BRANDS,
  ToolLogo,
} from "@/modules/onboarding/ui/components/tool-logo";

type ToolConnectionsHubProps = {
  tools: readonly ToolConnectionView[];
  tally: ToolConnectionsTally;
  agentName: string;
  avatarImage: string | null;
  onSelect: (tool: ToolConnectionView) => void;
  children?: React.ReactNode;
};

const ORBIT = 38;

function orbitPoint(index: number, total: number) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return { x: 50 + ORBIT * Math.cos(angle), y: 50 + ORBIT * Math.sin(angle) };
}

type LinkTone = "connected" | "pending" | "deferred" | "quiet";

function linkTone(tool: ToolConnectionView): LinkTone {
  if (tool.decision === "connected") return "connected";
  if (tool.decision === "authorized") return "pending";
  if (tool.decision === "deferred") return "deferred";
  return "quiet";
}

const LINK_STYLES: Record<
  LinkTone,
  { className: string; dash?: string; width: number }
> = {
  connected: {
    className: "stroke-(--persona-accent)",
    width: 0.7,
    dash: "1.6 1.4",
  },
  pending: { className: "stroke-amber-500", width: 0.45, dash: "0.8 1.2" },
  deferred: {
    className: "stroke-muted-foreground/45",
    width: 0.35,
    dash: "0.3 1.1",
  },
  quiet: { className: "stroke-border", width: 0.35 },
};

function Constellation({
  tools,
  agentName,
  avatarImage,
  onSelect,
}: Pick<
  ToolConnectionsHubProps,
  "tools" | "agentName" | "avatarImage" | "onSelect"
>) {
  const t = useTranslations("onboarding.toolConnections");
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative mx-auto aspect-square w-full max-w-64">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full overflow-visible">
        <circle
          cx="50"
          cy="50"
          r={ORBIT}
          className="fill-none stroke-border"
          strokeWidth="0.25"
          strokeDasharray="0.4 1.6"
        />
        <circle
          cx="50"
          cy="50"
          r="24"
          className="fill-(--persona-accent)/4 stroke-none"
        />
        {tools.map((tool, index) => {
          const point = orbitPoint(index, tools.length);
          const style = LINK_STYLES[linkTone(tool)];
          return (
            <line
              key={tool.toolkit}
              x1="50"
              y1="50"
              x2={point.x}
              y2={point.y}
              strokeWidth={style.width}
              strokeLinecap="round"
              strokeDasharray={style.dash}
              className={cn(
                "transition-[stroke] duration-500",
                style.className,
              )}>
              {style.dash && !reducedMotion && tool.decision === "connected" ? (
                <animate
                  attributeName="stroke-dashoffset"
                  from="6"
                  to="0"
                  dur="1.6s"
                  repeatCount="indefinite"
                />
              ) : null}
            </line>
          );
        })}
      </svg>

      <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5">
        <span className="relative flex size-16 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-(--persona-accent)/25 motion-safe:animate-ping motion-safe:animation-duration-[2.8s]"
          />
          <span className="relative flex size-16 items-center justify-center overflow-hidden rounded-full bg-card ring-2 ring-(--persona-accent) ring-offset-2 ring-offset-background">
            {avatarImage ? (
              <Image
                src={avatarImage}
                alt=""
                width={64}
                height={64}
                unoptimized
                className="size-16"
              />
            ) : (
              <span className="text-lg font-semibold text-(--persona-accent)">
                {agentName.slice(0, 1)}
              </span>
            )}
          </span>
        </span>
        <span className="max-w-24 truncate rounded-full bg-background/90 px-2 text-xs font-medium backdrop-blur">
          {agentName}
        </span>
      </div>

      {tools.map((tool, index) => {
        const point = orbitPoint(index, tools.length);
        const tone = linkTone(tool);
        return (
          <button
            key={tool.toolkit}
            type="button"
            onClick={() => onSelect(tool)}
            aria-label={t("hub.nodeLabel", {
              tool: TOOL_BRANDS[tool.toolkit].name,
              status: t(`status.${toolDisplayState(tool, "loading", null)}`),
            })}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2 rounded-xl bg-background p-0.5 outline-none transition-[transform,opacity,box-shadow] duration-300 hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50",
              tone === "connected" &&
                "shadow-[0_0_0_2px_var(--persona-accent),0_8px_24px_-8px_var(--persona-accent)]",
              tone === "pending" &&
                "shadow-[0_0_0_1.5px_var(--color-amber-500)]",
              tone === "quiet" &&
                tool.decision !== null &&
                "opacity-45 grayscale",
            )}>
            <ToolLogo toolkit={tool.toolkit} size="sm" />
          </button>
        );
      })}
    </div>
  );
}

function Stat({
  value,
  label,
  accent,
}: {
  value: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span
        className={cn(
          "font-mono text-xl font-semibold tabular-nums",
          accent && "text-(--persona-accent)",
        )}>
        {value}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function ToolConnectionsHub({
  tools,
  tally,
  agentName,
  avatarImage,
  onSelect,
  children,
}: ToolConnectionsHubProps) {
  const t = useTranslations("onboarding.toolConnections");
  const percent =
    tally.total === 0 ? 0 : Math.round((tally.decided / tally.total) * 100);

  return (
    <div className="flex flex-col gap-6 rounded-2xl border bg-linear-to-b from-(--persona-accent)/5 to-transparent p-5">
      <Constellation
        tools={tools}
        agentName={agentName}
        avatarImage={avatarImage}
        onSelect={onSelect}
      />

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium">
            {t("hub.progress", { decided: tally.decided, total: tally.total })}
          </p>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {percent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={tally.total}
          aria-valuenow={tally.decided}
          aria-label={t("hub.progress", {
            decided: tally.decided,
            total: tally.total,
          })}
          className="flex h-1.5 gap-1">
          {tools.map((tool) => (
            <span
              key={tool.toolkit}
              className={cn(
                "flex-1 rounded-full bg-muted transition-colors duration-500",
                tool.decision === "connected" && "bg-(--persona-accent)",
                tool.resolved &&
                  tool.decision !== "connected" &&
                  "bg-muted-foreground/40",
                tool.decision === "authorized" && "bg-amber-500/60",
              )}
            />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2 pt-1">
          <Stat value={tally.connected} label={t("hub.connected")} accent />
          <Stat value={tally.deferred} label={t("hub.later")} />
          <Stat value={tally.skipped} label={t("hub.skipped")} />
          <Stat value={tally.open} label={t("hub.open")} />
        </div>
      </div>

      {children}

      <ul className="flex flex-col gap-3 border-t pt-5 text-sm">
        <li className="flex items-start gap-3">
          <ShieldCheckIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-(--persona-accent)"
          />
          <span className="text-pretty text-muted-foreground">
            {t("assurances.permission", { name: agentName })}
          </span>
        </li>
        <li className="flex items-start gap-3">
          <KeyRoundIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-(--persona-accent)"
          />
          <span className="text-pretty text-muted-foreground">
            {t("assurances.tokens")}
          </span>
        </li>
        <li className="flex items-start gap-3">
          <UnplugIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-(--persona-accent)"
          />
          <span className="text-pretty text-muted-foreground">
            {t("assurances.revoke")}
          </span>
        </li>
      </ul>
    </div>
  );
}
