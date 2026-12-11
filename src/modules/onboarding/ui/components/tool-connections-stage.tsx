"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, ArrowRightIcon, Clock3Icon, GlobeIcon, PlugZapIcon, SearchIcon, SearchXIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import type { ToolkitSlug } from "@/lib/composio/toolkits"
import { cn } from "@/lib/utils"
import type { OnboardingOverview, ToolConnectionView } from "@/modules/onboarding/@types"
import { TOOL_CATALOG_MIN_QUERY } from "@/modules/onboarding/constants/messages"
import { useToolCatalogSearch } from "@/modules/onboarding/hooks/use-tool-catalog-search"
import { useToolConnections, type ToolConnectionsController } from "@/modules/onboarding/hooks/use-tool-connections"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"
import { ToolConnectionCard } from "@/modules/onboarding/ui/components/tool-connection-card"
import {
  matchesToolFilter,
  matchesToolSearch,
  TOOL_FILTERS,
  tallyToolConnections,
  type ToolFilter,
} from "@/modules/onboarding/ui/components/tool-connection-state"
import { ToolConnectionsHub } from "@/modules/onboarding/ui/components/tool-connections-hub"
import { catalogToolView, useToolCopy } from "@/modules/onboarding/ui/components/tool-presentation"

type ToolConnectionsStageProps = Pick<OnboardingOverview, "toolConnections" | "persona"> & {
  onCancel?: () => void
  onDone?: () => void
}

type ToolGridProps = {
  tools: readonly ToolConnectionView[]
  agentName: string
  controller: ToolConnectionsController
  openToolkit: ToolkitSlug | null
  onOpenChange: (toolkit: ToolkitSlug, open: boolean) => void
}

const GRID_CLASS = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"

function ToolGrid({ tools, agentName, controller, openToolkit, onOpenChange }: ToolGridProps) {
  return (
    <ul className={GRID_CLASS}>
      {tools.map((tool) => (
        <li key={tool.toolkit}>
          <ToolConnectionCard
            tool={tool}
            agentName={agentName}
            controller={controller}
            open={openToolkit === tool.toolkit}
            onOpenChange={(open) => onOpenChange(tool.toolkit, open)}
          />
        </li>
      ))}
    </ul>
  )
}

export function ToolConnectionsStage({ toolConnections, persona, onCancel, onDone }: ToolConnectionsStageProps) {
  const t = useTranslations("onboarding")
  const tc = useTranslations("onboarding.toolConnections")
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useToolConnections({ stage: toolConnections, onDone })
  const { view } = controller
  const [openToolkit, setOpenToolkit] = useState<ToolkitSlug | null>(null)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<ToolFilter>("all")
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const avatarImage = persona.current?.avatarImage || null
  const copy = useToolCopy(agentName)
  const catalog = useToolCatalogSearch(query, controller.available)
  const tally = tallyToolConnections(view)
  const decided = view.state === "decided"
  const generalFailure = controller.failure?.toolkit === null ? controller.failure.code : null
  const searched = view.tools.filter((tool) => matchesToolSearch([copy.name(tool), copy.category(tool)], query))
  const visible = searched.filter((tool) => matchesToolFilter(tool, filter))
  const known = new Set(view.tools.map((tool) => tool.toolkit))
  const catalogTools = catalog.results.filter((item) => !known.has(item.slug)).map(catalogToolView)
  const searchingCatalog = controller.available && query.trim().length >= TOOL_CATALOG_MIN_QUERY

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname)
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  const clearSearch = () => {
    setQuery("")
    setFilter("all")
  }

  const selectTool = (tool: ToolConnectionView) => {
    if (!visible.some((candidate) => candidate.toolkit === tool.toolkit)) clearSearch()
    setOpenToolkit(tool.toolkit)
  }

  const changeOpen = (toolkit: ToolkitSlug, open: boolean) => setOpenToolkit(open ? toolkit : null)

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <div className="flex flex-col gap-4">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" className="-ml-2 self-start text-muted-foreground" onClick={onCancel}>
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
        <Alert className="rounded-md">
          <PlugZapIcon aria-hidden="true" />
          <AlertTitle>{tc("unavailable.title")}</AlertTitle>
          <AlertDescription>{tc("unavailable.description")}</AlertDescription>
        </Alert>
      ) : null}

      <ToolConnectionsHub
        tools={view.tools}
        tally={tally}
        agentName={agentName}
        avatarImage={avatarImage}
        onSelect={selectTool}
      >
        {decided ? (
          <Button
            type="button"
            className="h-10 w-full rounded-md"
            disabled={controller.isFinishing}
            aria-busy={controller.isFinishing}
            onClick={controller.finish}
          >
            {controller.isFinishing ? <Spinner data-icon="inline-start" /> : null}
            {onCancel ? tc("hub.done") : tc("hub.continue")}
            {controller.isFinishing ? null : <ArrowRightIcon data-icon="inline-end" />}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full rounded-md"
            disabled={tally.deferrable === 0 || controller.busyToolkit !== null}
            aria-busy={controller.busyToolkit === "all"}
            onClick={() => void controller.deferRemaining()}
          >
            {controller.busyToolkit === "all" ? <Spinner data-icon="inline-start" /> : <Clock3Icon data-icon="inline-start" />}
            {tc("hub.deferRest", { count: tally.deferrable })}
          </Button>
        )}
        <p className="text-xs text-pretty text-muted-foreground lg:text-center">
          {decided
            ? tc("hub.continueHint")
            : tally.deferrable === 0 && tally.open > 0
              ? tc("hub.pendingHint")
              : tc("hub.optionalNote")}
        </p>
        {generalFailure ? (
          <p role="alert" className="text-sm text-destructive lg:text-center">
            {tc(`errors.${generalFailure}`, { tool: "" })}
          </p>
        ) : null}
      </ToolConnectionsHub>

      <section aria-label={tc("search.label")} className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <InputGroup className="h-10 rounded-md sm:max-w-sm">
            <InputGroupAddon>
              <SearchIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={query}
              autoComplete="off"
              aria-label={tc("search.label")}
              placeholder={controller.available ? tc("search.placeholder") : tc("search.placeholderLocal")}
              onChange={(event) => setQuery(event.target.value)}
            />
            {catalog.status === "loading" ? (
              <InputGroupAddon align="inline-end">
                <Spinner aria-hidden="true" />
              </InputGroupAddon>
            ) : query ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" className="rounded-md" aria-label={tc("search.clear")} onClick={() => setQuery("")}>
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          <div role="group" aria-label={tc("filters.label")} className="flex flex-wrap gap-1.5">
            {TOOL_FILTERS.map((option) => {
              const count = searched.filter((tool) => matchesToolFilter(tool, option)).length
              const pressed = filter === option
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
                  )}
                >
                  {tc(`filters.${option}`)}
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
                </button>
              )
            })}
          </div>
        </div>

        {visible.length > 0 ? (
          <ToolGrid
            tools={visible}
            agentName={agentName}
            controller={controller}
            openToolkit={openToolkit}
            onOpenChange={changeOpen}
          />
        ) : searchingCatalog ? null : (
          <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-6 py-12 text-center">
            <SearchXIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">{tc("empty.title")}</p>
            <p className="text-sm text-muted-foreground">{tc("empty.description")}</p>
            <Button type="button" variant="outline" size="sm" className="mt-2 rounded-md" onClick={clearSearch}>
              {tc("empty.clear")}
            </Button>
          </div>
        )}

        {searchingCatalog ? (
          <div className="flex flex-col gap-3 border-t pt-5">
            <div className="flex items-start gap-2">
              <GlobeIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="flex flex-col gap-0.5">
                <h2 className="text-sm font-semibold">{tc("catalogSearch.title")}</h2>
                <p className="text-xs text-pretty text-muted-foreground">{tc("catalogSearch.hint", { name: agentName })}</p>
              </div>
            </div>
            {catalog.status === "error" ? (
              <p role="alert" className="text-sm text-destructive">
                {tc(`errors.${catalog.error}`, { tool: "" })}
              </p>
            ) : catalogTools.length > 0 ? (
              <ToolGrid
                tools={catalogTools}
                agentName={agentName}
                controller={controller}
                openToolkit={openToolkit}
                onOpenChange={changeOpen}
              />
            ) : catalog.status === "ready" ? (
              <p className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                {tc("catalogSearch.empty", { query: query.trim() })}
              </p>
            ) : (
              <ul aria-busy="true" aria-label={tc("catalogSearch.loading")} className={GRID_CLASS}>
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
    </div>
  )
}
