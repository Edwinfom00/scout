import "server-only"
import { createEducationAction } from "@/lib/ai/actions/education"
import { createSkillSuggestionsAction } from "@/lib/ai/actions/skill-suggestions"
import { createWorkExperienceAction } from "@/lib/ai/actions/work-experience"
import type { AssistantAi } from "@/lib/ai/assistant-ai"
import type { ProfileModel } from "@/modules/professional-profile/@types"
import { EMPLOYMENT_TYPES, SKILL_SUGGESTION_LIMITS } from "@/modules/professional-profile/constants/profile"
import {
  modelEducationSchema,
  modelExperienceSchema,
  modelSkillsSchema,
} from "@/modules/professional-profile/validators/entry-proposal"

export const extractExperienceAction = createWorkExperienceAction({
  schema: modelExperienceSchema,
  employmentTypes: EMPLOYMENT_TYPES,
})

export const extractEducationAction = createEducationAction({ schema: modelEducationSchema })

export const suggestSkillsAction = createSkillSuggestionsAction({
  schema: modelSkillsSchema,
  limits: SKILL_SUGGESTION_LIMITS,
})

export function createProfileModel(ai: AssistantAi): ProfileModel {
  return {
    extractExperience: (description) => ai.run(extractExperienceAction, description),
    extractEducation: (description) => ai.run(extractEducationAction, description),
    suggestSkills: (request) => ai.run(suggestSkillsAction, request),
  }
}
