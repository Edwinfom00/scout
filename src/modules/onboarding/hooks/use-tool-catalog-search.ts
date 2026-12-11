"use client"

import { useEffect, useRef, useState } from "react"
import type { CatalogToolkitView, ToolConnectionsStageError } from "@/modules/onboarding/@types"
import { TOOL_CATALOG_MIN_QUERY, TOOL_CATALOG_SEARCH_DELAY_MS } from "@/modules/onboarding/constants/messages"
import { searchToolCatalogStage } from "@/modules/onboarding/server/actions"

type CatalogSearchState =
  | { status: "idle"; results: readonly CatalogToolkitView[] }
  | { status: "loading"; results: readonly CatalogToolkitView[] }
  | { status: "ready"; results: readonly CatalogToolkitView[] }
  | { status: "error"; results: readonly CatalogToolkitView[]; error: ToolConnectionsStageError | "generic" }

const IDLE: CatalogSearchState = { status: "idle", results: [] }

export function useToolCatalogSearch(query: string, enabled: boolean) {
  const [state, setState] = useState<CatalogSearchState>(IDLE)
  const latest = useRef(0)
  const trimmed = query.trim()
  const active = enabled && trimmed.length >= TOOL_CATALOG_MIN_QUERY

  useEffect(() => {
    const request = ++latest.current
    if (!active) return
    const timer = setTimeout(() => {
      setState((previous) => ({ status: "loading", results: previous.results }))
      searchToolCatalogStage({ query: trimmed })
        .then((result) => {
          if (request !== latest.current) return
          setState(result.ok ? { status: "ready", results: result.value } : { status: "error", results: [], error: result.error })
        })
        .catch(() => {
          if (request === latest.current) setState({ status: "error", results: [], error: "generic" })
        })
    }, TOOL_CATALOG_SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [active, trimmed])

  return active ? state : IDLE
}
