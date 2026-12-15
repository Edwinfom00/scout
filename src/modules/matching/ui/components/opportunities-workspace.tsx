"use client";

import { createContext, use, useState } from "react";
import type { MatchingError, SearchRunRecord } from "@/modules/matching/@types";
import {
  useOpportunitySearch,
  type OpportunitySearch,
} from "@/modules/matching/hooks/use-opportunity-search";

export type OpportunitiesPanel = "filters" | "run" | "statistics" | "learned";

type OpportunitiesWorkspace = {
  panel: OpportunitiesPanel | null;
  openPanel: (panel: OpportunitiesPanel) => void;
  closePanel: () => void;
  search: OpportunitySearch;
  latestRunError: MatchingError | null;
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

  return (
    <OpportunitiesWorkspaceContext
      value={{
        panel,
        openPanel: setPanel,
        closePanel: () => setPanel(null),
        search,
        latestRunError,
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
