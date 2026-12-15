import { schedules } from "@trigger.dev/sdk"
import { getDiscoveryEnv } from "@/lib/server-env"
import { listReadyAgentUserIds } from "@/modules/identity/server/agent-roster"
import { MATCHING_TASK_IDS, SEARCH_RUN_POLICY } from "@/modules/matching/constants/matching"
import { reapOpportunitySearches, scheduleOpportunitySearches } from "@/modules/matching/server/search-commands"

const MAX_PAGES_PER_TICK = 20

export const scheduledSearches = schedules.task({
  id: MATCHING_TASK_IDS.scheduledSearches,
  cron: "15 * * * *",
  maxDuration: 600,
  run: async () => {
    const reaped = await reapOpportunitySearches()
    if (getDiscoveryEnv().DISCOVERY_SCHEDULED_RUNS !== "enabled") return { reaped, enabled: false, dispatched: 0, skipped: 0 }
    let after: string | null = null
    let dispatched = 0
    let skipped = 0
    for (let page = 0; page < MAX_PAGES_PER_TICK; page += 1) {
      const userIds = await listReadyAgentUserIds(after, SEARCH_RUN_POLICY.scheduledUsersPerTick)
      if (userIds.length === 0) break
      const result = await scheduleOpportunitySearches(userIds)
      dispatched += result.dispatched
      skipped += result.skipped
      after = userIds[userIds.length - 1]
    }
    return { reaped, enabled: true, dispatched, skipped }
  },
})
