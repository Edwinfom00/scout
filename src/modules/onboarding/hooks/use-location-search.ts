"use client"

import { useEffect, useRef, useState } from "react"
import type { PlaceSuggestion } from "@/modules/geography/@types"
import { PLACE_SEARCH_LIMITS } from "@/modules/geography/constants/places"
import { searchLocations } from "@/modules/onboarding/server/actions"

const DEBOUNCE_MS = 200

type SearchState = { key: string; places: readonly PlaceSuggestion[] }

export function useLocationSearch(open: boolean) {
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<SearchState>({ key: "", places: [] })
  const cache = useRef(new Map<string, readonly PlaceSuggestion[]>())
  const key = query.replace(/\s+/g, " ").trim().toLocaleLowerCase()
  const searchable = open && key.length >= PLACE_SEARCH_LIMITS.queryMin

  useEffect(() => {
    if (!searchable) return
    let cancelled = false
    const cached = cache.current.get(key)
    const timer = setTimeout(
      async () => {
        if (cached) {
          setResult({ key, places: cached })
          return
        }
        try {
          const found = await searchLocations(key)
          const places = found.ok ? found.value : []
          cache.current.set(key, places)
          if (!cancelled) setResult({ key, places })
        } catch {
          if (!cancelled) setResult({ key, places: [] })
        }
      },
      cached ? 0 : DEBOUNCE_MS,
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchable, key])

  return {
    query,
    setQuery,
    places: searchable && result.key === key ? result.places : [],
    loading: searchable && result.key !== key,
    reset: () => setQuery(""),
  }
}
