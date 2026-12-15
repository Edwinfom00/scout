"use client"

import { useEffect, useRef } from "react"
import { INFINITE_SCROLL_ROOT_MARGIN } from "@/modules/matching/constants/feed"

type UseInfiniteScrollOptions = {
  enabled: boolean
  onReach: () => void
}

export function useInfiniteScroll({ enabled, onReach }: UseInfiniteScrollOptions) {
  const sentinel = useRef<HTMLDivElement | null>(null)
  const latest = useRef(onReach)

  useEffect(() => {
    latest.current = onReach
  })

  useEffect(() => {
    const element = sentinel.current
    if (!enabled || element === null || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current()
      },
      { rootMargin: INFINITE_SCROLL_ROOT_MARGIN },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [enabled])

  return sentinel
}
