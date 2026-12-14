import { useTranslations } from "next-intl";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { settingsHref } from "@/components/workspace/workspace-routes";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { OverviewAgent } from "@/modules/workspace/@types";
import { OVERVIEW_CARD_LINK_CLASS } from "@/modules/workspace/constants/overview";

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
    <Link
      href={settingsHref("persona")}
      aria-label={t("agentLink", { name: agent.name })}
      className={`${OVERVIEW_CARD_LINK_CLASS} block p-4`}
      style={accentStyle}>
      <p className="text-xs text-muted-foreground">
        {t("agentCaption")}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <Avatar className="size-9 bg-muted">
          <AvatarImage src={agent.avatarImage} alt="" />
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground group-hover/card:underline">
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
    </Link>
  );
}
