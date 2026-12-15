import { metadata, queue, schemaTask } from "@trigger.dev/sdk"
import { durableTaskPayload, opaqueId } from "@/lib/trigger/task-payload"
import { MATCHING_TASK_IDS } from "@/modules/matching/constants/matching"
import { failInterruptedOpportunitySearch, runOpportunitySearch } from "@/modules/matching/server/search-commands"

export const searchRunPayload = durableTaskPayload({ runId: opaqueId })

const searchQueue = queue({ name: "matching-search", concurrencyLimit: 10 })

export const runSearch = schemaTask({
  id: MATCHING_TASK_IDS.runSearch,
  schema: searchRunPayload,
  queue: searchQueue,
  maxDuration: 900,
  retry: { maxAttempts: 2, factor: 2, minTimeoutInMs: 5_000, maxTimeoutInMs: 60_000, randomize: true },
  run: async ({ runId }) => {
    const run = await runOpportunitySearch(runId)
    metadata.set("state", run.state)
    return { runId: run.id, state: run.state, failure: run.failure, counters: run.counters, chargedSeconds: run.chargedSeconds }
  },
  onFailure: async ({ payload }) => {
    await failInterruptedOpportunitySearch(payload.runId)
  },
})
