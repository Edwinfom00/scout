"use client"

import { useMemo } from "react"
import { useLocale } from "next-intl"

export function useCountryName() {
  const locale = useLocale()
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region", fallback: "code" })
    return (code: string) => {
      try {
        return names.of(code) ?? code
      } catch {
        return code
      }
    }
  }, [locale])
}
