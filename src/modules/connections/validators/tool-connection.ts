import { z } from "zod";
import { ComposioToolkit } from "@/lib/composio/toolkits";
import type { OfferedTool } from "@/modules/connections/@types";
import {
  CONNECTION_ACCESS,
  OFFERED_TOOLS,
  TOOL_CONNECTION_SET_ASIDE_DECISIONS,
} from "@/modules/connections/constants/connections";

const toolkitSchema = z.enum(
  Object.values(ComposioToolkit) as [ComposioToolkit, ...ComposioToolkit[]],
);

export function offeredToolOf(toolkit: string): OfferedTool | null {
  return OFFERED_TOOLS.find((tool) => tool.toolkit === toolkit) ?? null;
}

export const toolkitInputSchema = z.object({ toolkit: toolkitSchema }).strict();

export const authorizeConnectionSchema = z
  .object({
    toolkit: toolkitSchema,
    access: z
      .array(z.enum(CONNECTION_ACCESS))
      .min(1)
      .max(CONNECTION_ACCESS.length),
  })
  .strict()
  .refine((input) => new Set(input.access).size === input.access.length, {
    path: ["access"],
  })
  .refine(
    (input) =>
      input.access.every(
        (access) =>
          offeredToolOf(input.toolkit)?.access.includes(access) ?? false,
      ),
    { path: ["access"] },
  );

export const setAsideConnectionSchema = z
  .object({
    toolkit: toolkitSchema,
    decision: z.enum(TOOL_CONNECTION_SET_ASIDE_DECISIONS),
  })
  .strict();

export function orderedAccess<T extends string>(access: readonly T[]): T[] {
  return CONNECTION_ACCESS.filter((value) =>
    (access as readonly string[]).includes(value),
  ) as T[];
}
