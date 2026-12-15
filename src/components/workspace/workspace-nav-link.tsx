"use client"

import { Suspense } from "react"
import { useTranslations } from "next-intl"
import { Link, usePathname } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { isActiveNavHref, WORKSPACE_NAV_ITEMS, type WorkspaceNavItem } from "@/components/workspace/workspace-navigation"

type NavPlacement = "bar" | "tabs"

type WorkspaceNavLinkProps = {
  item: WorkspaceNavItem
  placement: NavPlacement
}

const PLACEMENT_CLASSES = {
  bar: "h-full min-w-16 px-2 after:inset-x-0 after:bottom-0 after:h-0.5 lg:min-w-20",
  tabs: "h-full flex-1 pt-1 after:inset-x-1/4 after:top-0 after:h-0.5 after:rounded-b-full",
} as const

function WorkspaceNavLink({ item, placement, isActive }: WorkspaceNavLinkProps & { isActive: boolean }) {
  const t = useTranslations("workspace.nav")
  const Icon = item.icon
  const className = cn(
    "relative flex flex-col items-center justify-center gap-1 text-xs leading-none text-muted-foreground outline-none transition-colors",
    "after:absolute after:scale-x-0 after:bg-brand after:transition-transform after:content-['']",
    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
    PLACEMENT_CLASSES[placement]
  )
  const content = (
    <>
      <Icon className="size-5 md:size-6" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
      <span className={cn("truncate", placement === "tabs" && "text-[0.6875rem]")}>{t(item.key)}</span>
    </>
  )

  if (!item.href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title={t("soon")}
        className={cn(className, "cursor-not-allowed opacity-50")}
      >
        {content}
      </span>
    )
  }

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(className, "hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:after:scale-x-100")}
    >
      {content}
    </Link>
  )
}

function ActiveWorkspaceNavLink({ item, placement }: WorkspaceNavLinkProps) {
  const pathname = usePathname()
  return <WorkspaceNavLink item={item} placement={placement} isActive={isActiveNavHref(pathname, item.href)} />
}

const ITEM_CLASSES = {
  bar: "flex",
  tabs: "flex flex-1",
} as const

export function WorkspaceNavItems({ placement }: { placement: NavPlacement }) {
  return WORKSPACE_NAV_ITEMS.map((item) => (
    <li key={item.key} className={ITEM_CLASSES[placement]}>
      <Suspense fallback={<WorkspaceNavLink item={item} placement={placement} isActive={false} />}>
        <ActiveWorkspaceNavLink item={item} placement={placement} />
      </Suspense>
    </li>
  ))
}
