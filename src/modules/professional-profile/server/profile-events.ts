import "server-only"
import type { ProfileChange, ProfileChangeSink } from "@/modules/professional-profile/@types"

export const logProfileChange: ProfileChangeSink = (change) => {
  console.info(JSON.stringify({ ...change, at: new Date().toISOString() }))
}

export function logProfileChangeFailure(change: ProfileChange, error: unknown) {
  console.error(
    JSON.stringify({
      type: "professional_profile.change.delivery_failed",
      change: change.type,
      recordId: change.profileVersionId,
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}

export function logAssistFailure(error: unknown) {
  console.error(
    JSON.stringify({
      type: "professional_profile.assist.failed",
      error: error instanceof Error ? error.name : "unknown",
      at: new Date().toISOString(),
    }),
  )
}

export function logCvImportEvent(event: { type: string }) {
  const line = JSON.stringify({ ...event, at: new Date().toISOString() })
  if (event.type.endsWith("failed")) console.error(line)
  else console.info(line)
}
