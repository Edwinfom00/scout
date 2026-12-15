"use client"

import { useFormatter } from "next-intl"
import { useAnimatedNumber } from "@/modules/matching/hooks/use-animated-number"

export function AnimatedCount({ value }: { value: number }) {
  const format = useFormatter()
  return <>{format.number(useAnimatedNumber(value))}</>
}
