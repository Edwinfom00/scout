import { metadata, queue, schemaTask } from "@trigger.dev/sdk"
import { durableTaskPayload, opaqueId } from "@/lib/trigger/task-payload"
import { DISCOVERY_TASK_IDS, SOURCE_SCHEDULE_POLICY } from "@/modules/discovery/constants/sources"
import { failInterruptedSourceSync, runSourceSync } from "@/modules/discovery/server/discovery-commands"

export const sourceSyncPayload = durableTaskPayload({ runId: opaqueId })

const sourceSyncQueue = queue({ name: "discovery-source-sync", concurrencyLimit: SOURCE_SCHEDULE_POLICY.syncConcurrency })

export const syncSource = schemaTask({
  id: DISCOVERY_TASK_IDS.syncSource,
  schema: sourceSyncPayload,
  queue: sourceSyncQueue,
  maxDuration: 600,
  retry: { maxAttempts: 3, factor: 2, minTimeoutInMs: 5_000, maxTimeoutInMs: 120_000, randomize: true },
  run: async ({ runId }) => {
    const report = await runSourceSync(runId)
    metadata.set("outcome", report.outcome ?? "none")
    return report
  },
  onFailure: async ({ payload }) => {
    await failInterruptedSourceSync(payload.runId)
  },
})
