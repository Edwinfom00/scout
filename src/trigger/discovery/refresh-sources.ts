import { schedules } from "@trigger.dev/sdk"
import { DISCOVERY_TASK_IDS } from "@/modules/discovery/constants/sources"
import { registerBundledSources, requestSourceRefresh } from "@/modules/discovery/server/discovery-commands"

export const refreshSources = schedules.task({
  id: DISCOVERY_TASK_IDS.refreshSources,
  cron: "0 */3 * * *",
  maxDuration: 300,
  run: async (payload) => {
    const catalog = await registerBundledSources()
    const outcome = await requestSourceRefresh({ trigger: "scheduled", correlationId: `schedule:${payload.timestamp.getTime()}` })
    return {
      catalog,
      due: outcome.plan.due.length,
      fresh: outcome.plan.fresh.length,
      ineligible: outcome.plan.ineligible.length,
      dispatched: outcome.dispatched.length,
      reused: outcome.reused.length,
      failed: outcome.failed.length,
    }
  },
})
