"use client";

import { createContext, use, useCallback, useState } from "react";
import type { MatchingError, SearchRunRecord } from "@/modules/matching/@types";
import {
  useOpportunitySearch,
  type OpportunitySearch,
} from "@/modules/matching/hooks/use-opportunity-search";

export type FeedNavPlacement = "column" | "rail";

export type OpportunitiesPanel = "filters" | "run" | "statistics" | "learned";

type OpportunitiesWorkspace = {
  panel: OpportunitiesPanel | null;
  openPanel: (panel: OpportunitiesPanel) => void;
  closePanel: () => void;
  search: OpportunitySearch;
  latestRunError: MatchingError | null;
  navSlots: Record<FeedNavPlacement, HTMLElement | null>;
  setNavSlot: (placement: FeedNavPlacement, element: HTMLElement | null) => void;
};

const OpportunitiesWorkspaceContext =
  createContext<OpportunitiesWorkspace | null>(null);

type OpportunitiesWorkspaceProviderProps = {
  latestRun: SearchRunRecord | null;
  latestRunError: MatchingError | null;
  children: React.ReactNode;
};

export function OpportunitiesWorkspaceProvider({
  latestRun,
  latestRunError,
  children,
}: OpportunitiesWorkspaceProviderProps) {
  const [panel, setPanel] = useState<OpportunitiesPanel | null>(null);
  const search = useOpportunitySearch({ latestRun });
  const [navSlots, setNavSlots] = useState<Record<FeedNavPlacement, HTMLElement | null>>({ column: null, rail: null });
  const setNavSlot = useCallback((placement: FeedNavPlacement, element: HTMLElement | null) => {
    setNavSlots((current) => (current[placement] === element ? current : { ...current, [placement]: element }));
  }, []);

  return (
    <OpportunitiesWorkspaceContext
      value={{
        panel,
        openPanel: setPanel,
        closePanel: () => setPanel(null),
        search,
        latestRunError,
        navSlots,
        setNavSlot,
      }}>
      {children}
    </OpportunitiesWorkspaceContext>
  );
}

export function useOpportunitiesWorkspace() {
  const workspace = use(OpportunitiesWorkspaceContext);
  if (workspace === null)
    throw new Error(
      "useOpportunitiesWorkspace needs an OpportunitiesWorkspaceProvider",
    );
  return workspace;
}

export function usePanelState(panel: OpportunitiesPanel) {
  const { panel: current, openPanel, closePanel } = useOpportunitiesWorkspace();
  return {
    open: current === panel,
    onOpenChange: (next: boolean) => (next ? openPanel(panel) : closePanel()),
  };
}

export function FeedNavSlot({ placement }: { placement: FeedNavPlacement }) {
  const { setNavSlot } = useOpportunitiesWorkspace();
  const register = useCallback((element: HTMLElement | null) => setNavSlot(placement, element), [placement, setNavSlot]);
  return <div ref={register} className={placement === "column" ? "contents xl:hidden" : "sticky bottom-6 flex flex-col gap-2"} />;
}
