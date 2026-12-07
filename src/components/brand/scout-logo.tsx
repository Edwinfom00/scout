import { cn } from "@/lib/utils"

import { ScoutMark } from "./scout-mark"

type ScoutLogoProps = {
  className?: string
  markClassName?: string
}

export function ScoutWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-semibold tracking-tight text-foreground", className)}>
      Scout<span className="text-brand">.</span>
    </span>
  )
}

export function ScoutLogo({ className, markClassName }: ScoutLogoProps) {
  return (
    <span
      role="img"
      aria-label="Scout."
      className={cn("inline-flex items-center gap-2.5 text-xl", className)}
    >
      <ScoutMark className={cn("size-[1.6em]", markClassName)} />
      <ScoutWordmark />
    </span>
  )
}
