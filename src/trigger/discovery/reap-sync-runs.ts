import { schedules } from "@trigger.dev/sdk"
import { DISCOVERY_TASK_IDS } from "@/modules/discovery/constants/sources"
import { reapSourceSyncRuns } from "@/modules/discovery/server/discovery-commands"

export const reapSyncRuns = schedules.task({
  id: DISCOVERY_TASK_IDS.reapSyncRuns,
  cron: "*/30 * * * *",
  maxDuration: 120,
  run: async () => ({ reaped: (await reapSourceSyncRuns()).length }),
})
