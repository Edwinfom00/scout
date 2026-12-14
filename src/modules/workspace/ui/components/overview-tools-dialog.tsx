"use client";

import { useState } from "react";
import { PlugZapIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToolBrowser } from "@/modules/onboarding/hooks/use-tool-browser";
import { useToolConnections } from "@/modules/onboarding/hooks/use-tool-connections";
import { PERSONA_ACCENT_CLASS } from "@/modules/onboarding/ui/components/persona-accent";
import { ProfileEntryDialog } from "@/modules/onboarding/ui/components/profile-entry-dialog";
import { tallyToolConnections } from "@/modules/onboarding/ui/components/tool-connection-state";
import { ToolConnectionsBrowser } from "@/modules/onboarding/ui/components/tool-connections-browser";
import { useToolCopy } from "@/modules/onboarding/ui/components/tool-presentation";
import type {
  OverviewAccent,
  OverviewConnections,
} from "@/modules/workspace/@types";

type OverviewToolsDialogProps = {
  connections: OverviewConnections;
  open: boolean;
  onClose: () => void;
  returnTo: string;
};

const TITLE_ID = "overview-tools-dialog-title";

function accentStyle(accent: OverviewAccent | null): React.CSSProperties {
  return {
    "--persona-accent-light": accent?.light ?? "var(--brand)",
    "--persona-accent-dark": accent?.dark ?? "var(--brand)",
  } as React.CSSProperties;
}

export function OverviewToolsDialog({
  connections,
  open,
  onClose,
  returnTo,
}: OverviewToolsDialogProps) {
  const t = useTranslations("workspace.overview.aside.connect");
  const tc = useTranslations("onboarding.toolConnections");
  const { agentName } = connections;
  const controller = useToolConnections({ stage: connections.stage });
  const copy = useToolCopy(agentName);
  const browser = useToolBrowser(controller.view.tools, (tool) => [
    copy.name(tool),
    copy.category(tool),
  ]);
  const [isExpanded, setIsExpanded] = useState(false);
  const tally = tallyToolConnections(controller.view);
  const busy = controller.busyToolkit !== null;

  const close = () => {
    browser.clear();
    onClose();
  };

  return (
    <ProfileEntryDialog
      open={open}
      title={t("title")}
      description={t("description", { name: agentName })}
      breadcrumb={t("breadcrumb")}
      titleFieldId={TITLE_ID}
      isExpanded={isExpanded}
      onToggleExpanded={() => setIsExpanded((value) => !value)}
      onRequestClose={close}
      isNew={false}
      isConfirmOpen={false}
      onConfirmOpenChange={() => undefined}
      onSaveDraft={close}
      onDiscard={close}
      busy={busy}>
      <div
        style={accentStyle(connections.accent)}
        className={cn(PERSONA_ACCENT_CLASS, "flex min-h-0 flex-1 flex-col")}>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto [scrollbar-width:none] px-5 pt-2 pb-4 [&::-webkit-scrollbar]:hidden max-sm:px-4 *:shrink-0">
          <div className="flex flex-col gap-1">
            <h2
              id={TITLE_ID}
              tabIndex={-1}
              className="text-lg font-semibold outline-none">
              {t("title")}
            </h2>
            <p className="text-sm text-pretty text-muted-foreground">
              {t("description", { name: agentName })}
            </p>
          </div>

          {!controller.available ? (
            <Alert className="rounded-md">
              <PlugZapIcon aria-hidden="true" />
              <AlertTitle>{tc("unavailable.title")}</AlertTitle>
              <AlertDescription>
                {tc("unavailable.description")}
              </AlertDescription>
            </Alert>
          ) : null}

          <ToolConnectionsBrowser
            browser={browser}
            controller={controller}
            agentName={agentName}
            compact={!isExpanded}
            returnTo={returnTo}
          />
        </div>

        <div className="flex flex-row items-center gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p className="mr-auto text-xs text-muted-foreground">
            {t("summary", { connected: tally.connected, total: tally.total })}
          </p>
          <Button
            type="button"
            size="sm"
            className="rounded-md max-sm:h-9 max-sm:px-4"
            disabled={busy}
            onClick={close}>
            {t("done")}
          </Button>
        </div>
      </div>
    </ProfileEntryDialog>
  );
}
