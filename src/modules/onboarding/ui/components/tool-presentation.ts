"use client"

import { useTranslations } from "next-intl"
import { isCuratedToolkit, type ToolkitSlug } from "@/lib/composio/toolkits"
import type { ConnectionAccess } from "@/modules/connections/@types"
import type { CatalogToolkitView, ToolConnectionView } from "@/modules/onboarding/@types"
import { TOOL_BRANDS } from "@/modules/onboarding/ui/components/tool-logo"

type ToolIdentity = Pick<ToolConnectionView, "toolkit" | "catalog" | "category">

function titleCase(slug: ToolkitSlug) {
  return slug
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

export function toolNameOf(tool: Pick<ToolConnectionView, "toolkit" | "catalog">): string {
  if (isCuratedToolkit(tool.toolkit)) return TOOL_BRANDS[tool.toolkit].name
  return tool.catalog?.name ?? titleCase(tool.toolkit)
}

export function catalogToolView(item: CatalogToolkitView): ToolConnectionView {
  return {
    toolkit: item.slug,
    source: "catalog",
    category: null,
    catalog: item,
    offeredAccess: ["read", "act"],
    recommended: false,
    decision: null,
    access: [],
    decidedAt: null,
    resolved: false,
  }
}

function curatedKey<K extends string>(toolkit: ToolkitSlug, suffix: K) {
  return `tools.${toolkit}.${suffix}` as `tools.gmail.${K & ("why" | ConnectionAccess)}`
}

export function useToolCopy(agentName: string) {
  const t = useTranslations("onboarding.toolConnections")

  return {
    name: toolNameOf,
    category(tool: ToolIdentity) {
      if (tool.category) return t(`categories.${tool.category}`)
      return tool.catalog?.categories[0] ?? t("categories.catalog")
    },
    why(tool: ToolIdentity) {
      if (isCuratedToolkit(tool.toolkit)) return t(curatedKey(tool.toolkit, "why"), { name: agentName })
      return tool.catalog?.description ?? t("catalogWhy", { tool: toolNameOf(tool), name: agentName })
    },
    access(tool: ToolIdentity, access: ConnectionAccess) {
      if (isCuratedToolkit(tool.toolkit)) return t(curatedKey(tool.toolkit, access))
      return t(`catalogAccess.${access}`, { tool: toolNameOf(tool) })
    },
  }
}
