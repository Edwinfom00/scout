"use client"

import { useCallback, useEffect, useState } from "react"
import { useReducedMotion } from "@/modules/onboarding/hooks/use-reduced-motion"

export const READER_ABOUT_ANCHOR = "about"

export function useDocumentReader(documentKey: string | null) {
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()
  const [read, setRead] = useState<ReadonlySet<string>>(new Set())
  const [active, setActive] = useState<string>(READER_ABOUT_ANCHOR)
  const [trackedKey, setTrackedKey] = useState(documentKey)

  if (trackedKey !== documentKey) {
    setTrackedKey(documentKey)
    setRead(new Set())
    setActive(READER_ABOUT_ANCHOR)
  }

  useEffect(() => {
    if (!scroller || documentKey === null) return

    const endObserver = new IntersectionObserver(
      (entries) => {
        const finished = entries.filter((entry) => entry.isIntersecting).map((entry) => (entry.target as HTMLElement).dataset.readerEnd)
        if (finished.length === 0) return
        setRead((previous) => {
          const next = new Set(previous)
          for (const key of finished) if (key) next.add(key)
          return next.size === previous.size ? previous : next
        })
      },
      { root: scroller, threshold: 0 },
    )

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)
        const key = (visible[0]?.target as HTMLElement | undefined)?.dataset.readerSection
        if (key) setActive(key)
      },
      { root: scroller, rootMargin: "0px 0px -75% 0px", threshold: 0 },
    )

    scroller.querySelectorAll("[data-reader-end]").forEach((element) => endObserver.observe(element))
    scroller.querySelectorAll("[data-reader-section]").forEach((element) => activeObserver.observe(element))
    return () => {
      endObserver.disconnect()
      activeObserver.disconnect()
    }
  }, [scroller, documentKey])

  const scrollTo = useCallback(
    (key: string) => {
      const target = scroller?.querySelector<HTMLElement>(`[data-reader-section="${key}"]`)
      if (!scroller || !target) return
      scroller.scrollTo({ top: target.offsetTop - 12, behavior: reducedMotion ? "auto" : "smooth" })
      scroller.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" })
      target.focus({ preventScroll: true })
    },
    [scroller, reducedMotion],
  )

  return { setScroller, read, active, scrollTo }
}

export type DocumentReaderController = ReturnType<typeof useDocumentReader>
