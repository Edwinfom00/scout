"use client"

import { useEffect, useState } from "react"

export function useNow(ticking: boolean) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!ticking) return
    const timer = setInterval(() => setNow(new Date()), 1_000)
    return () => clearInterval(timer)
  }, [ticking])

  return now
}

export function elapsedSecondsOf(since: Date, now: Date) {
  return Math.max(0, Math.floor((now.getTime() - since.getTime()) / 1_000))
}

export function formatElapsed(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}
