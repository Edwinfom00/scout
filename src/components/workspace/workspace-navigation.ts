import { BellIcon, BotIcon, BriefcaseBusinessIcon, HouseIcon, SendIcon, type LucideIcon } from "lucide-react"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"

export type WorkspaceNavKey = "overview" | "opportunities" | "applications" | "agent" | "notifications"

export type WorkspaceNavItem = {
  key: WorkspaceNavKey
  icon: LucideIcon
  href: string | null
}

export const WORKSPACE_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  { key: "overview", icon: HouseIcon, href: WORKSPACE_ROUTES.overview },
  { key: "opportunities", icon: BriefcaseBusinessIcon, href: WORKSPACE_ROUTES.opportunities },
  { key: "applications", icon: SendIcon, href: null },
  { key: "agent", icon: BotIcon, href: null },
  { key: "notifications", icon: BellIcon, href: null },
]

export function isActiveNavHref(pathname: string, href: string | null) {
  if (!href) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}
