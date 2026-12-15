"use client"

import { useCallback, useEffect, useRef } from "react"
import { OPPORTUNITY_LIST_LIMITS } from "@/modules/matching/constants/matching"
import { PRESENTED_BATCH_DELAY_MS, PRESENTED_VISIBLE_RATIO } from "@/modules/matching/constants/feed"
import { markOpportunitiesPresented } from "@/modules/matching/server/actions"

const OPPORTUNITY_ID_ATTRIBUTE = "opportunityId"

function chunks<T>(items: readonly T[], size: number) {
  const result: T[][] = []
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size))
  return result
}

export function usePresentedTracker() {
  const queued = useRef(new Set<string>())
  const reported = useRef(new Set<string>())
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const observer = useRef<IntersectionObserver | null>(null)

  const flush = useCallback(() => {
    timer.current = null
    const ids = [...queued.current]
    queued.current.clear()
    for (const batch of chunks(ids, OPPORTUNITY_LIST_LIMITS.maxPageSize)) {
      markOpportunitiesPresented({ opportunityIds: batch })
        .then((result) => {
          if (!result.ok) for (const id of batch) reported.current.delete(id)
        })
        .catch(() => {
          for (const id of batch) reported.current.delete(id)
        })
    }
  }, [])

  const observerOf = useCallback(() => {
    if (observer.current) return observer.current
    observer.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < PRESENTED_VISIBLE_RATIO) continue
          const id = (entry.target as HTMLElement).dataset[OPPORTUNITY_ID_ATTRIBUTE]
          if (!id || reported.current.has(id)) continue
          reported.current.add(id)
          queued.current.add(id)
          observer.current?.unobserve(entry.target)
        }
        if (queued.current.size > 0 && timer.current === null) timer.current = setTimeout(flush, PRESENTED_BATCH_DELAY_MS)
      },
      { threshold: [PRESENTED_VISIBLE_RATIO] },
    )
    return observer.current
  }, [flush])

  useEffect(
    () => () => {
      observer.current?.disconnect()
      observer.current = null
      if (timer.current !== null) {
        clearTimeout(timer.current)
        flush()
      }
    },
    [flush],
  )

  return useCallback(
    (element: HTMLElement | null) => {
      if (!element || typeof IntersectionObserver === "undefined") return
      const current = observerOf()
      current.observe(element)
      return () => current.unobserve(element)
    },
    [observerOf],
  )
}
