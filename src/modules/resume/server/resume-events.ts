import "server-only"
import type { ResumeEvent } from "@/modules/resume/@types"

export function logResumeEvent(event: ResumeEvent) {
  const line = JSON.stringify({ ...event, at: new Date().toISOString() })
  if (event.type.endsWith("failed")) console.error(line)
  else console.info(line)
}

export function logResumeSetupFailure(error: unknown) {
  console.error(
    JSON.stringify({
      type: "resume.setup.failed",
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}
