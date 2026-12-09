import { metadata, schemaTask } from "@trigger.dev/sdk"
import { durableTaskPayload, opaqueId } from "@/lib/trigger/task-payload"
import { RESUME_TASK_IDS } from "@/modules/resume/constants/resume"
import { failResumeRender, runResumeRender } from "@/modules/resume/server/resume"

export const resumeRenderPayload = durableTaskPayload({ renderId: opaqueId })

export const renderResume = schemaTask({
  id: RESUME_TASK_IDS.render,
  schema: resumeRenderPayload,
  maxDuration: 120,
  run: async ({ renderId }) => {
    await runResumeRender(renderId, (stage) => {
      metadata.set("stage", stage)
    })
  },
  onFailure: async ({ payload }) => {
    await failResumeRender(payload.renderId)
  },
})
