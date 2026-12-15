"use client"

import { useEffect, useRef, useState } from "react"

const DURATION_MS = 700

function easeOut(progress: number) {
  return 1 - (1 - progress) ** 3
}

export function useAnimatedNumber(target: number) {
  const [shown, setShown] = useState(target)
  const shownRef = useRef(target)

  useEffect(() => {
    const from = shownRef.current
    if (from === target) return
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DURATION_MS
    const startedAt = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - startedAt) / duration)
      const value = Math.round(from + (target - from) * easeOut(progress))
      shownRef.current = value
      setShown(value)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shown
}
