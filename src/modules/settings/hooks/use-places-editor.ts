"use client"

import { useEffect, useState, useTransition } from "react"
import { useLocale } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import type { GeographicTargetContent, PlaceCandidate, SearchablePlaceKind } from "@/modules/geography/@types"
import { PLACE_DIRECTORY_SEARCH_LIMITS, PLACE_LOCALES } from "@/modules/geography/constants/target"
import { confirmGeographyStage, searchGeographyPlaces } from "@/modules/onboarding/server/actions"
import { toPlacesDraft, toTargetInput, type PlacesDraft } from "@/modules/settings/hooks/places-values"

export type PlacesSaveError = "invalid_input" | "unauthenticated" | "unavailable"

const SEARCH_DELAY_MS = 250

export function usePlaceSearch(kinds: readonly SearchablePlaceKind[]) {
  const locale = useLocale()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<readonly PlaceCandidate[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const kindsKey = kinds.join(",")
  const trimmed = query.trim()
  const searchable = trimmed.length >= PLACE_DIRECTORY_SEARCH_LIMITS.queryMin

  useEffect(() => {
    if (!searchable) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setIsSearching(true)
      const result = await searchGeographyPlaces({
        query: trimmed,
        kinds: kindsKey.split(","),
        locale: (PLACE_LOCALES as readonly string[]).includes(locale) ? locale : "en",
      })
      if (cancelled) return
      setResults(result.ok ? result.value : [])
      setIsSearching(false)
    }, SEARCH_DELAY_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed, searchable, kindsKey, locale])

  return {
    query,
    setQuery,
    results: searchable ? results : [],
    isSearching: searchable && isSearching,
    clear: () => {
      setQuery("")
      setResults([])
    },
  }
}

export function usePlacesEditor(target: GeographicTargetContent | null) {
  const router = useRouter()
  const [draft, setDraft] = useState<PlacesDraft>(() => toPlacesDraft(target))
  const [issues, setIssues] = useState<Readonly<Record<string, string>>>({})
  const [error, setError] = useState<PlacesSaveError | null>(null)
  const [isPending, startTransition] = useTransition()

  const reset = () => {
    setDraft(toPlacesDraft(target))
    setIssues({})
    setError(null)
  }

  const save = () =>
    new Promise<boolean>((resolve) => {
      setError(null)
      setIssues({})
      startTransition(async () => {
        try {
          const result = await confirmGeographyStage(toTargetInput(draft))
          if (result.ok) {
            router.refresh()
            resolve(true)
            return
          }
          if (result.error === "invalid_input") {
            setError("invalid_input")
            setIssues(result.issues)
          } else {
            setError(result.error === "unauthenticated" ? "unauthenticated" : "unavailable")
          }
          resolve(false)
        } catch {
          setError("unavailable")
          resolve(false)
        }
      })
    })

  return {
    draft,
    update: (change: (draft: PlacesDraft) => PlacesDraft) => setDraft(change),
    isDirty: JSON.stringify(draft) !== JSON.stringify(toPlacesDraft(target)),
    issues,
    error,
    isPending,
    reset,
    save,
  }
}

export type PlacesEditor = ReturnType<typeof usePlacesEditor>
