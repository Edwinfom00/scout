"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import type {
  ComposioErrorCode,
  ComposioToolkit,
} from "@/lib/composio/toolkits";
import type {
  ConnectionAccess,
  SetAsideDecision,
} from "@/modules/connections/@types";
import type {
  ToolConnectionsStageError,
  ToolConnectionsStageOverview,
  ToolConnectionsStageResult,
  ToolConnectionsStageView,
} from "@/modules/onboarding/@types";
import {
  authorizeToolConnectionStage,
  deferRemainingToolConnectionsStage,
  getToolConnectionsStage,
  setAsideToolConnectionStage,
  verifyToolConnectionStage,
} from "@/modules/onboarding/server/actions";

export type ToolConnectionsErrorCode =
  ToolConnectionsStageError | ComposioErrorCode | "generic";

export type ToolConnectionsFailure = {
  toolkit: ComposioToolkit | null;
  code: ToolConnectionsErrorCode;
};

type UseToolConnectionsOptions = {
  stage: ToolConnectionsStageOverview;
  onDone?: () => void;
};

export function useToolConnections({
  stage,
  onDone,
}: UseToolConnectionsOptions) {
  const router = useRouter();
  const [view, setView] = useState<ToolConnectionsStageView>(stage.view);
  const [busyToolkit, setBusyToolkit] = useState<
    ComposioToolkit | "all" | null
  >(null);
  const [failure, setFailure] = useState<ToolConnectionsFailure | null>(null);
  const [isFinishing, startFinishing] = useTransition();

  const run = useCallback(
    async (
      target: ComposioToolkit | "all",
      action: () => Promise<ToolConnectionsStageResult>,
    ) => {
      setBusyToolkit(target);
      setFailure(null);
      try {
        const result = await action();
        if (result.ok) {
          setView(result.value);
          return true;
        }
        setFailure({
          toolkit: target === "all" ? null : target,
          code: result.error,
        });
        return false;
      } catch {
        setFailure({
          toolkit: target === "all" ? null : target,
          code: "generic",
        });
        return false;
      } finally {
        setBusyToolkit(null);
      }
    },
    [],
  );

  const authorize = useCallback(
    (toolkit: ComposioToolkit, access: readonly ConnectionAccess[]) =>
      run(toolkit, () =>
        authorizeToolConnectionStage({ toolkit, access: [...access] }),
      ),
    [run],
  );

  const setAside = useCallback(
    (toolkit: ComposioToolkit, decision: SetAsideDecision) =>
      run(toolkit, () => setAsideToolConnectionStage({ toolkit, decision })),
    [run],
  );

  const deferRemaining = useCallback(
    () => run("all", () => deferRemainingToolConnectionsStage()),
    [run],
  );

  const reload = useCallback(
    (toolkit: ComposioToolkit) => run(toolkit, () => getToolConnectionsStage()),
    [run],
  );

  const verify = useCallback(
    (toolkit: ComposioToolkit) =>
      run(toolkit, async () => {
        const result = await verifyToolConnectionStage({ toolkit });
        return result.ok ? { ok: true, value: result.value.view } : result;
      }),
    [run],
  );

  const reportFailure = useCallback(
    (toolkit: ComposioToolkit, code: ToolConnectionsErrorCode) => {
      setFailure({ toolkit, code });
    },
    [],
  );

  const finish = () => {
    startFinishing(() => {
      onDone?.();
      router.refresh();
    });
  };

  return {
    view,
    available: stage.available,
    busyToolkit,
    failure,
    isFinishing,
    authorize,
    setAside,
    deferRemaining,
    reload,
    verify,
    reportFailure,
    finish,
  };
}

export type ToolConnectionsController = ReturnType<typeof useToolConnections>;
