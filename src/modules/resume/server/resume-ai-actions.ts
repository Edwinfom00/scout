import "server-only"
import { createResumeWordingAction } from "@/lib/ai/actions/resume-wording"
import type { AssistantAi } from "@/lib/ai/assistant-ai"
import type { ResumeWordingModel } from "@/modules/resume/@types"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { resumeWordingOutputSchema } from "@/modules/resume/validators/resume"

export function createResumeWordingModel(ai: AssistantAi, maxOutputTokens?: number): ResumeWordingModel {
  const action = createResumeWordingAction({
    schema: resumeWordingOutputSchema,
    limits: {
      bullets: RESUME_LIMITS.bullets,
      bullet: RESUME_LIMITS.bullet,
      description: RESUME_LIMITS.description,
      text: RESUME_LIMITS.text,
    },
    maxOutputTokens,
  })
  return (request) => ai.run(action, request)
}
