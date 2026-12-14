"use client";

import { GlobeIcon, SearchIcon, SearchXIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { ToolkitSlug } from "@/lib/composio/toolkits";
import { cn } from "@/lib/utils";
import type { ToolConnectionView } from "@/modules/onboarding/@types";
import { TOOL_CATALOG_MIN_QUERY } from "@/modules/onboarding/constants/messages";
import type { ToolBrowser } from "@/modules/onboarding/hooks/use-tool-browser";
import { useToolCatalogSearch } from "@/modules/onboarding/hooks/use-tool-catalog-search";
import type { ToolConnectionsController } from "@/modules/onboarding/hooks/use-tool-connections";
import { ToolConnectionCard } from "@/modules/onboarding/ui/components/tool-connection-card";
import {
  matchesToolFilter,
  TOOL_FILTERS,
} from "@/modules/onboarding/ui/components/tool-connection-state";
import { catalogToolView } from "@/modules/onboarding/ui/components/tool-presentation";

type ToolConnectionsBrowserProps = {
  browser: ToolBrowser;
  controller: ToolConnectionsController;
  agentName: string;
  compact?: boolean;
  returnTo?: string;
  autoFocusSearch?: boolean;
};

type ToolGridProps = {
  tools: readonly ToolConnectionView[];
  agentName: string;
  controller: ToolConnectionsController;
  openToolkit: ToolkitSlug | null;
  onOpenChange: (toolkit: ToolkitSlug, open: boolean) => void;
  gridClass: string;
  returnTo?: string;
};

function gridClassOf(compact: boolean) {
  return compact
    ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
    : "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";
}

function ToolGrid({
  tools,
  agentName,
  controller,
  openToolkit,
  onOpenChange,
  gridClass,
  returnTo,
}: ToolGridProps) {
  return (
    <ul className={gridClass}>
      {tools.map((tool) => (
        <li key={tool.toolkit}>
          <ToolConnectionCard
            tool={tool}
            agentName={agentName}
            controller={controller}
            open={openToolkit === tool.toolkit}
            onOpenChange={(open) => onOpenChange(tool.toolkit, open)}
            returnTo={returnTo}
          />
        </li>
      ))}
    </ul>
  );
}

export function ToolConnectionsBrowser({
  browser,
  controller,
  agentName,
  compact = false,
  returnTo,
  autoFocusSearch = false,
}: ToolConnectionsBrowserProps) {
  const tc = useTranslations("onboarding.toolConnections");
  const {
    query,
    setQuery,
    filter,
    setFilter,
    openToolkit,
    searched,
    visible,
    clear,
    changeOpen,
  } = browser;
  const catalog = useToolCatalogSearch(query, controller.available);
  const known = new Set(controller.view.tools.map((tool) => tool.toolkit));
  const catalogTools = catalog.results
    .filter((item) => !known.has(item.slug))
    .map(catalogToolView);
  const searchingCatalog =
    controller.available && query.trim().length >= TOOL_CATALOG_MIN_QUERY;
  const gridClass = gridClassOf(compact);
  const gridProps = {
    agentName,
    controller,
    openToolkit,
    onOpenChange: changeOpen,
    gridClass,
    returnTo,
  };

  return (
    <section
      aria-label={tc("search.label")}
      className="flex min-w-0 flex-col gap-5">
      <div
        className={cn(
          "flex flex-col gap-3",
          !compact && "sm:flex-row sm:items-center",
        )}>
        <InputGroup
          className={cn("h-10 rounded-md", !compact && "sm:max-w-sm")}>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            autoComplete="off"
            autoFocus={autoFocusSearch}
            aria-label={tc("search.label")}
            placeholder={
              controller.available
                ? tc("search.placeholder")
                : tc("search.placeholderLocal")
            }
            onChange={(event) => setQuery(event.target.value)}
          />
          {catalog.status === "loading" ? (
            <InputGroupAddon align="inline-end">
              <Spinner aria-hidden="true" />
            </InputGroupAddon>
          ) : query ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                className="rounded-md"
                aria-label={tc("search.clear")}
                onClick={() => setQuery("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <div
          role="group"
          aria-label={tc("filters.label")}
          className="flex flex-wrap gap-1.5">
          {TOOL_FILTERS.map((option) => {
            const count = searched.filter((tool) =>
              matchesToolFilter(tool, option),
            ).length;
            const pressed = filter === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={pressed}
                onClick={() => setFilter(option)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  pressed
                    ? "border-(--persona-accent)/50 bg-(--persona-accent)/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                )}>
                {tc(`filters.${option}`)}
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length > 0 ? (
        <ToolGrid tools={visible} {...gridProps} />
      ) : searchingCatalog ? null : (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-6 py-12 text-center">
          <SearchXIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          <p className="text-sm font-medium">{tc("empty.title")}</p>
          <p className="text-sm text-muted-foreground">
            {tc("empty.description")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 rounded-md"
            onClick={clear}>
            {tc("empty.clear")}
          </Button>
        </div>
      )}

      {searchingCatalog ? (
        <div className="flex flex-col gap-3 border-t pt-5">
          <div className="flex items-start gap-2">
            <GlobeIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold">
                {tc("catalogSearch.title")}
              </h2>
              <p className="text-xs text-pretty text-muted-foreground">
                {tc("catalogSearch.hint", { name: agentName })}
              </p>
            </div>
          </div>
          {catalog.status === "error" ? (
            <p role="alert" className="text-sm text-destructive">
              {tc(`errors.${catalog.error}`, { tool: "" })}
            </p>
          ) : catalogTools.length > 0 ? (
            <ToolGrid tools={catalogTools} {...gridProps} />
          ) : catalog.status === "ready" ? (
            <p className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              {tc("catalogSearch.empty", { query: query.trim() })}
            </p>
          ) : (
            <ul
              aria-busy="true"
              aria-label={tc("catalogSearch.loading")}
              className={gridClass}>
              {[0, 1, 2].map((index) => (
                <li key={index}>
                  <Skeleton className="h-36 rounded-md" />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
