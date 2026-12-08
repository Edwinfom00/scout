import "server-only"
import { createCvImportAction } from "@/lib/ai/actions/cv-import"
import { createEducationAction } from "@/lib/ai/actions/education"
import { createSkillSuggestionsAction } from "@/lib/ai/actions/skill-suggestions"
import { createWorkExperienceAction } from "@/lib/ai/actions/work-experience"
import type { AssistantAi } from "@/lib/ai/assistant-ai"
import type { CvModel, ProfileModel } from "@/modules/professional-profile/@types"
import {
  EMPLOYMENT_TYPES,
  LANGUAGE_LEVELS,
  SKILL_SUGGESTION_LIMITS,
} from "@/modules/professional-profile/constants/profile"
import { CV_MODEL_SCHEMAS, type CvModelSection } from "@/modules/professional-profile/validators/cv-import"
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

const CV_SECTIONS = Object.keys(CV_MODEL_SCHEMAS) as CvModelSection[]

export function createCvImportActions(maxOutputTokens?: number) {
  return Object.fromEntries(
    CV_SECTIONS.map((section) => [
      section,
      createCvImportAction({
        section,
        schema: CV_MODEL_SCHEMAS[section],
        employmentTypes: EMPLOYMENT_TYPES,
        languageLevels: LANGUAGE_LEVELS,
        maxOutputTokens,
      }),
    ]),
  ) as Record<CvModelSection, ReturnType<typeof createCvImportAction>>
}

export function createCvModel(ai: AssistantAi, maxOutputTokens?: number): CvModel {
  const actions = createCvImportActions(maxOutputTokens)
  return {
    extract: (section, text) => ai.run(actions[section], text),
  }
}
