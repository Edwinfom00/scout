import { useTranslations } from "next-intl";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { OverviewAgent } from "@/modules/workspace/@types";

const ACTIVE_STATES = new Set<OverviewAgent["state"]>(["ready"]);

export function OverviewAgentCard({ agent }: { agent: OverviewAgent }) {
  const t = useTranslations("workspace.overview.sidebar");
  const isActive = ACTIVE_STATES.has(agent.state);
  const accentStyle = agent.accent
    ? ({
        "--agent-accent": agent.accent.light,
        "--agent-accent-dark": agent.accent.dark,
      } as React.CSSProperties)
    : undefined;

  return (
    <section
      aria-labelledby="overview-agent"
      className="rounded-md bg-card p-4 ring-1 ring-foreground/10"
      style={accentStyle}>
      <p id="overview-agent" className="text-xs text-muted-foreground">
        {t("agentCaption")}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <Avatar className="size-9 bg-muted">
          <AvatarImage src={agent.avatarImage} alt="" />
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {agent.name}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                isActive
                  ? "bg-(--agent-accent,var(--brand)) dark:bg-(--agent-accent-dark,var(--brand))"
                  : "bg-muted-foreground/50",
              )}
            />
            {t(`agentStates.${agent.state}`)}
          </p>
        </div>
      </div>
      {agent.mode ? (
        <p className="mt-3 text-xs text-foreground">
          {t.rich("agentMode", {
            mode: t(`modes.${agent.mode}`),
            strong: (chunks) => <span className="font-semibold">{chunks}</span>,
          })}
        </p>
      ) : null}
    </section>
  );
}
