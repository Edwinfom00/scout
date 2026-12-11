import { z } from "zod"
import { TOOLKIT_SLUG_PATTERN, type ToolkitSlug } from "@/lib/composio/toolkits"
import type { ConnectionAccess, OfferedTool } from "@/modules/connections/@types"
import {
  CATALOG_QUERY_MAX_LENGTH,
  CATALOG_TOOL_ACCESS,
  CONNECTION_ACCESS,
  OFFERED_TOOLS,
  TOOL_CONNECTION_SET_ASIDE_DECISIONS,
} from "@/modules/connections/constants/connections"

const toolkitSchema = z.string().regex(TOOLKIT_SLUG_PATTERN)

export function curatedToolOf(toolkit: string): OfferedTool | null {
  return OFFERED_TOOLS.find((tool) => tool.toolkit === toolkit) ?? null
}

export function catalogTool(toolkit: ToolkitSlug): OfferedTool {
  return { toolkit, category: null, access: CATALOG_TOOL_ACCESS, recommended: false, source: "catalog" }
}

export function offeredToolOf(toolkit: ToolkitSlug): OfferedTool {
  return curatedToolOf(toolkit) ?? catalogTool(toolkit)
}

export const toolkitInputSchema = z.object({ toolkit: toolkitSchema }).strict()

export const authorizeConnectionSchema = z
  .object({
    toolkit: toolkitSchema,
    access: z.array(z.enum(CONNECTION_ACCESS)).min(1).max(CONNECTION_ACCESS.length),
  })
  .strict()
  .refine((input) => new Set(input.access).size === input.access.length, { path: ["access"] })
  .refine(
    (input) =>
      input.access.every((access) => (offeredToolOf(input.toolkit).access as readonly ConnectionAccess[]).includes(access)),
    { path: ["access"] },
  )

export const setAsideConnectionSchema = z
  .object({
    toolkit: toolkitSchema,
    decision: z.enum(TOOL_CONNECTION_SET_ASIDE_DECISIONS),
  })
  .strict()

export const catalogSearchSchema = z.object({ query: z.string().trim().min(1).max(CATALOG_QUERY_MAX_LENGTH) }).strict()

export function orderedAccess<T extends string>(access: readonly T[]): T[] {
  return CONNECTION_ACCESS.filter((value) => (access as readonly string[]).includes(value)) as T[]
}
