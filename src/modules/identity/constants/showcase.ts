import type { CuratedToolkit } from "@/lib/composio/toolkits"

export const AUTH_FIELD_FUNNEL = [
  { id: "read", value: 1284 },
  { id: "ranked", value: 12 },
  { id: "worth", value: 3 },
] as const

export const AUTH_FIELD_ORBIT_RADIUS = 0.78

export const AUTH_FIELD_SOURCES = [
  { id: "linkedin", name: "LinkedIn", angle: 128 },
  { id: "gmail", name: "Gmail", angle: 170 },
  { id: "googlecalendar", name: "Calendar", angle: 212 },
  { id: "outlook", name: "Outlook", angle: 254 },
  { id: "github", name: "GitHub", angle: 296 },
  { id: "slack", name: "Slack", angle: 338 },
] as const satisfies readonly { id: CuratedToolkit; name: string; angle: number }[]

export const AUTH_FIELD_OPPORTUNITIES = [
  { id: "lumen", angle: 30, distance: 0.9, fit: 94, chipPlacement: "above" },
  { id: "northwind", angle: 80, distance: 0.86, fit: 88, chipPlacement: "below" },
] as const
