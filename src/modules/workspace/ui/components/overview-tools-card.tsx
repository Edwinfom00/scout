import { useTranslations } from "next-intl";
import { ToolLogo } from "@/components/shared/tool-logo";
import type { OverviewTool } from "@/modules/workspace/@types";

export function OverviewToolsCard({
  tools,
}: {
  tools: readonly OverviewTool[];
}) {
  const t = useTranslations("workspace.overview.aside");

  return (
    <section
      aria-labelledby="overview-tools"
      className="rounded-md bg-card p-4 ring-1 ring-foreground/10">
      <h2 id="overview-tools" className="text-sm font-semibold text-foreground">
        {t("toolsTitle")}
      </h2>
      {tools.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {tools.map((tool) => (
            <li key={tool.toolkit} className="flex items-center gap-3">
              <ToolLogo toolkit={tool.toolkit} name={tool.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">{tool.name}</p>
                <p className="text-xs text-muted-foreground">
                  {tool.access
                    .map((access) => t(`access.${access}`))
                    .join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{t("toolsEmpty")}</p>
      )}
    </section>
  );
}
