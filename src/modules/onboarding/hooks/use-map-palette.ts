"use client"

import { useSyncExternalStore } from "react"
import { MAP_PALETTES, type MapPalette } from "@/modules/onboarding/constants/geography"

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

function isDarkTheme() {
  return document.documentElement.classList.contains("dark")
}

export function useMapPalette(): MapPalette {
  const isDark = useSyncExternalStore(subscribe, isDarkTheme, () => true)
  return isDark ? MAP_PALETTES.dark : MAP_PALETTES.light
}
