import "server-only"
import { tool, type ToolSet } from "ai"
import type { z } from "zod"

export type BoundOperation<Subject> = {
  name: string
  description: string
  inputSchema: z.ZodType
  run(subject: Subject, input: unknown): Promise<unknown>
}

export function toBoundTools<Subject>(operations: readonly BoundOperation<Subject>[], subject: Subject): ToolSet {
  return Object.fromEntries(
    operations.map((operation) => [
      operation.name,
      tool({
        description: operation.description,
        inputSchema: operation.inputSchema,
        execute: async (input: unknown) => operation.run(subject, input),
      }),
    ]),
  )
}
