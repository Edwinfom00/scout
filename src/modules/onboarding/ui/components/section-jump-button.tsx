"use client"

import { ArrowUpIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

type SectionJumpButtonProps = {
  label: string
  onClick: () => void
}

export function SectionJumpButton({ label, onClick }: SectionJumpButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="-my-0.5 min-w-20 shrink-0 justify-between font-normal text-muted-foreground tabular-nums hover:text-foreground"
      onClick={onClick}
    >
      {label}
      <ArrowUpIcon data-icon="inline-end" aria-hidden="true" />
    </Button>
  )
}
