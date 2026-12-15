"use client"

import { useEffect, useState, type RefObject } from "react"
import { FLOATING_BAR } from "@/modules/matching/constants/feed"
import { currentPositionOf, floatingVisibilityOf } from "@/modules/matching/hooks/feed-scroll"

type FeedScroll = { visible: boolean; scrolled: boolean; position: number }

export function useFeedScroll(listRef: RefObject<HTMLElement | null>) {
  const [scroll, setScroll] = useState<FeedScroll>({ visible: false, scrolled: false, position: 0 })

  useEffect(() => {
    let previousY = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const lastY = previousY
      previousY = y
      const items = listRef.current?.children
      const position = items
        ? currentPositionOf(items.length, (index) => items[index].getBoundingClientRect().bottom, FLOATING_BAR.anchorOffset)
        : 0
      setScroll((current) => {
        const visible = floatingVisibilityOf(current.visible, y, lastY)
        const scrolled = y >= FLOATING_BAR.revealAfter
        const unchanged = visible === current.visible && scrolled === current.scrolled && position === current.position
        return unchanged ? current : { visible, scrolled, position }
      })
    }
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [listRef])

  return scroll
}

export function scrollToFeedTop() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
}
