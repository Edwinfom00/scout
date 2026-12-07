"use client"

import { useCallback, useSyncExternalStore } from "react"
import {
  applyThemePreference,
  darkSchemeQuery,
  DEFAULT_THEME_PREFERENCE,
  readThemePreference,
  THEME_CHANGE_EVENT,
  storeThemePreference,
  type ThemePreference,
} from "@/lib/theme/theme"

function subscribe(onChange: () => void) {
  const schemeQuery = darkSchemeQuery()

  function syncFromOutside() {
    applyThemePreference(readThemePreference())
    onChange()
  }

  window.addEventListener("storage", syncFromOutside)
  window.addEventListener(THEME_CHANGE_EVENT, onChange)
  schemeQuery.addEventListener("change", syncFromOutside)

  return () => {
    window.removeEventListener("storage", syncFromOutside)
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
    schemeQuery.removeEventListener("change", syncFromOutside)
  }
}

function getServerPreference(): ThemePreference {
  return DEFAULT_THEME_PREFERENCE
}

export function useTheme() {
  const preference = useSyncExternalStore(subscribe, readThemePreference, getServerPreference)

  const setPreference = useCallback((next: ThemePreference) => {
    storeThemePreference(next)
    applyThemePreference(next)
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
  }, [])

  return { preference, setPreference }
}
