"use client";

import { useState } from "react";
import type { ToolkitSlug } from "@/lib/composio/toolkits";
import type { ToolConnectionView } from "@/modules/onboarding/@types";
import {
  matchesToolFilter,
  matchesToolSearch,
  type ToolFilter,
} from "@/modules/onboarding/ui/components/tool-connection-state";

type ToolSearchText = (tool: ToolConnectionView) => readonly string[];

export function useToolBrowser(
  tools: readonly ToolConnectionView[],
  searchText: ToolSearchText,
) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ToolFilter>("all");
  const [openToolkit, setOpenToolkit] = useState<ToolkitSlug | null>(null);
  const searched = tools.filter((tool) =>
    matchesToolSearch(searchText(tool), query),
  );
  const visible = searched.filter((tool) => matchesToolFilter(tool, filter));

  const clear = () => {
    setQuery("");
    setFilter("all");
  };

  const select = (tool: ToolConnectionView) => {
    if (!visible.some((candidate) => candidate.toolkit === tool.toolkit))
      clear();
    setOpenToolkit(tool.toolkit);
  };

  const changeOpen = (toolkit: ToolkitSlug, open: boolean) =>
    setOpenToolkit(open ? toolkit : null);

  return {
    query,
    setQuery,
    filter,
    setFilter,
    openToolkit,
    searched,
    visible,
    clear,
    select,
    changeOpen,
  };
}

export type ToolBrowser = ReturnType<typeof useToolBrowser>;
