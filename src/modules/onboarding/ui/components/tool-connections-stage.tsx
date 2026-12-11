"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  Clock3Icon,
  PlugZapIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ComposioToolkit } from "@/lib/composio/toolkits";
import { cn } from "@/lib/utils";
import type {
  OnboardingOverview,
  ToolConnectionView,
} from "@/modules/onboarding/@types";
import { useToolConnections } from "@/modules/onboarding/hooks/use-tool-connections";
import {
  PERSONA_ACCENT_CLASS,
  personaAccentStyle,
} from "@/modules/onboarding/ui/components/persona-accent";
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header";
import { ToolConnectionCard } from "@/modules/onboarding/ui/components/tool-connection-card";
import { tallyToolConnections } from "@/modules/onboarding/ui/components/tool-connection-state";
import { ToolConnectionsHub } from "@/modules/onboarding/ui/components/tool-connections-hub";

type ToolConnectionsStageProps = Pick<
  OnboardingOverview,
  "toolConnections" | "persona"
> & {
  onCancel?: () => void;
  onDone?: () => void;
};

function firstOpenToolkit(
  tools: readonly ToolConnectionView[],
): ComposioToolkit | null {
  return (
    (
      tools.find((tool) => tool.decision === "authorized") ??
      tools.find((tool) => !tool.resolved)
    )?.toolkit ?? null
  );
}

export function ToolConnectionsStage({
  toolConnections,
  persona,
  onCancel,
  onDone,
}: ToolConnectionsStageProps) {
  const t = useTranslations("onboarding");
  const tc = useTranslations("onboarding.toolConnections");
  const containerRef = useRef<HTMLDivElement>(null);
  const controller = useToolConnections({ stage: toolConnections, onDone });
  const { view } = controller;
  const [openToolkit, setOpenToolkit] = useState<ComposioToolkit | null>(() =>
    firstOpenToolkit(toolConnections.view.tools),
  );
  const agentName =
    persona.current?.displayName ?? persona.catalog.defaults.displayName;
  const avatarImage = persona.current?.avatarImage || null;
  const tally = tallyToolConnections(view);
  const decided = view.state === "decided";
  const recommended = view.tools.filter((tool) => tool.recommended);
  const optional = view.tools.filter((tool) => !tool.recommended);
  const generalFailure =
    controller.failure?.toolkit === null ? controller.failure.code : null;

  useEffect(() => {
    if (window.location.search)
      window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus();
  }, []);

  const selectTool = (tool: ToolConnectionView) => {
    setOpenToolkit(tool.toolkit);
    document
      .getElementById(`tool-${tool.toolkit}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const renderCards = (tools: readonly ToolConnectionView[]) =>
    tools.map((tool) => (
      <li
        key={tool.toolkit}
        id={`tool-${tool.toolkit}`}
        className="scroll-mt-24">
        <ToolConnectionCard
          tool={tool}
          agentName={agentName}
          controller={controller}
          open={openToolkit === tool.toolkit}
          onOpenChange={(open) => setOpenToolkit(open ? tool.toolkit : null)}
        />
      </li>
    ));

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={personaAccentStyle(
        persona.catalog,
        persona.current?.accentColorKey,
      )}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}>
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 self-start text-muted-foreground"
            onClick={onCancel}>
            <ArrowLeftIcon data-icon="inline-start" />
            {tc("back")}
          </Button>
        ) : null}
        <StageHeader
          eyebrow={`${t("shell.stepNumber", { number: "08" })} · ${t("stages.tool_connections")}`}
          title={onCancel ? tc("editTitle") : tc("title", { name: agentName })}
          description={tc("description", { name: agentName })}
        />
      </div>

      {!controller.available ? (
        <Alert>
          <PlugZapIcon aria-hidden="true" />
          <AlertTitle>{tc("unavailable.title")}</AlertTitle>
          <AlertDescription>{tc("unavailable.description")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <aside className="xl:sticky xl:top-20 xl:order-last">
          <ToolConnectionsHub
            tools={view.tools}
            tally={tally}
            agentName={agentName}
            avatarImage={avatarImage}
            onSelect={selectTool}>
            <div className="flex flex-col gap-2">
              {decided ? (
                <Button
                  type="button"
                  className="h-10 w-full rounded-md"
                  disabled={controller.isFinishing}
                  aria-busy={controller.isFinishing}
                  onClick={controller.finish}>
                  {controller.isFinishing ? (
                    <Spinner data-icon="inline-start" />
                  ) : null}
                  {onCancel ? tc("hub.done") : tc("hub.continue")}
                  {controller.isFinishing ? null : (
                    <ArrowRightIcon data-icon="inline-end" />
                  )}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full rounded-md"
                  disabled={
                    tally.deferrable === 0 || controller.busyToolkit !== null
                  }
                  aria-busy={controller.busyToolkit === "all"}
                  onClick={() => void controller.deferRemaining()}>
                  {controller.busyToolkit === "all" ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <Clock3Icon data-icon="inline-start" />
                  )}
                  {tc("hub.deferRest", { count: tally.deferrable })}
                </Button>
              )}
              <p className="text-center text-xs text-pretty text-muted-foreground">
                {decided
                  ? tc("hub.continueHint")
                  : tally.deferrable === 0 && tally.open > 0
                    ? tc("hub.pendingHint")
                    : tc("hub.optionalNote")}
              </p>
              {generalFailure ? (
                <p
                  role="alert"
                  className="text-center text-sm text-destructive">
                  {tc(`errors.${generalFailure}`, { tool: "" })}
                </p>
              ) : null}
            </div>
          </ToolConnectionsHub>
        </aside>

        <div className="flex min-w-0 flex-col gap-10">
          <section
            aria-labelledby="tools-recommended"
            className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2
                id="tools-recommended"
                className="text-lg font-semibold tracking-[-0.02em]">
                {tc("sections.recommended")}
              </h2>
              <p className="text-sm text-pretty text-muted-foreground">
                {tc("sections.recommendedHint", { name: agentName })}
              </p>
            </div>
            <ul className="flex flex-col gap-3">{renderCards(recommended)}</ul>
          </section>

          {optional.length > 0 ? (
            <section
              aria-labelledby="tools-optional"
              className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  id="tools-optional"
                  className="text-lg font-semibold tracking-[-0.02em]">
                  {tc("sections.optional")}
                </h2>
                <p className="text-sm text-pretty text-muted-foreground">
                  {tc("sections.optionalHint")}
                </p>
              </div>
              <ul className="flex flex-col gap-3">{renderCards(optional)}</ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
