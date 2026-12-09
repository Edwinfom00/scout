import { metadata, schemaTask } from "@trigger.dev/sdk"
import { durableTaskPayload, opaqueId } from "@/lib/trigger/task-payload"
import { RESUME_TASK_IDS } from "@/modules/resume/constants/resume"
import { failResumeGeneration, runResumeGeneration } from "@/modules/resume/server/resume"

export const resumeGenerationPayload = durableTaskPayload({ generationId: opaqueId })

export const generateResume = schemaTask({
  id: RESUME_TASK_IDS.generate,
  schema: resumeGenerationPayload,
  maxDuration: 300,
  run: async ({ generationId }) => {
    await runResumeGeneration(generationId, (stage) => {
      metadata.set("stage", stage)
    })
  },
  onFailure: async ({ payload }) => {
    await failResumeGeneration(payload.generationId)
  },
})
