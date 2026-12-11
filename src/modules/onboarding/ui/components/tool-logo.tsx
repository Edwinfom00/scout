"use client"

import { useState } from "react"
import Image from "next/image"
import type { CuratedToolkit, ToolkitSlug } from "@/lib/composio/toolkits"
import { cn } from "@/lib/utils"

export const TOOL_BRANDS: Record<CuratedToolkit, { name: string }> = {
  linkedin: { name: "LinkedIn" },
  gmail: { name: "Gmail" },
  outlook: { name: "Outlook" },
  googlecalendar: { name: "Google Calendar" },
  github: { name: "GitHub" },
  slack: { name: "Slack" },
}

const COMPOSIO_LOGO_ORIGIN = "https://logos.composio.dev/api/"

export function composioLogoOf(toolkit: ToolkitSlug) {
  return `${COMPOSIO_LOGO_ORIGIN}${encodeURIComponent(toolkit)}`
}

type ToolLogoProps = {
  toolkit: ToolkitSlug
  logo?: string | null
  name?: string
  size?: "sm" | "md"
  className?: string
}

const SIZES = {
  md: { box: "size-11", image: 26 },
  sm: { box: "size-9", image: 20 },
}

export function ToolLogo({ toolkit, logo, name, size = "md", className }: ToolLogoProps) {
  const source = logo ?? composioLogoOf(toolkit)
  const [failed, setFailed] = useState<string | null>(null)
  const dimension = SIZES[size].image

  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center rounded-md border bg-background", SIZES[size].box, className)}
    >
      {failed === source ? (
        <span className="text-sm font-semibold text-muted-foreground uppercase">{(name ?? toolkit).charAt(0)}</span>
      ) : (
        <Image
          src={source}
          alt=""
          width={dimension}
          height={dimension}
          unoptimized
          className="object-contain"
          style={{ width: dimension, height: dimension }}
          onError={() => setFailed(source)}
        />
      )}
    </span>
  )
}
