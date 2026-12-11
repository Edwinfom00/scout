import "server-only"
import type { TemplatesChange, TemplatesChangeSink } from "@/modules/templates/@types"

export const logTemplatesChange: TemplatesChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logTemplatesChangeFailure(change: TemplatesChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "templates.change.delivery_failed",
      change: change.type,
      templateVersionId: change.templateVersionId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
