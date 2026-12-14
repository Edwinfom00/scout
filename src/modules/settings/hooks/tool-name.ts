import { isCuratedToolkit, TOOL_BRANDS, type ToolkitSlug } from "@/lib/composio/toolkits"

type ToolIdentity = { toolkit: ToolkitSlug; catalog: { name: string } | null }

function titleCase(slug: string) {
  return slug
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

export function toolNameOf(tool: ToolIdentity): string {
  if (isCuratedToolkit(tool.toolkit)) return TOOL_BRANDS[tool.toolkit].name
  return tool.catalog?.name ?? titleCase(tool.toolkit)
}
