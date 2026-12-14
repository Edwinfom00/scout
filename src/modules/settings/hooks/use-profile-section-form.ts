"use client"

import { useCallback, useState } from "react"
import { useFieldArray, useForm, type FieldPath } from "react-hook-form"
import type { FactOrigin } from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import type {
  ProfessionalProfileInput,
  ProfessionalProfileValues,
} from "@/modules/professional-profile/validators/profile"
import type { ProfileValues } from "@/modules/settings/hooks/profile-values"
import type { ProfileSave, ProfileSaveError } from "@/modules/settings/hooks/use-profile-save"
import { normalizeSkill, skillAddOutcome } from "@/modules/settings/validators/profile-skills"

export type SkillAddResult = "added" | "empty" | "duplicate" | "full"

export function useProfileSectionForm(profile: ProfileSave) {
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const form = useForm<ProfessionalProfileInput, unknown, ProfessionalProfileValues>({
    defaultValues: profile.values(),
    mode: "onTouched",
    shouldFocusError: false,
  })
  const skills = useFieldArray({ control: form.control, name: "skills", keyName: "fieldKey" })
  const languages = useFieldArray({ control: form.control, name: "languages", keyName: "fieldKey" })

  const addSkill = useCallback(
    (name: string, origin: FactOrigin): SkillAddResult => {
      const skill = normalizeSkill(name).slice(0, PROFILE_LIMITS.skill)
      const outcome = skillAddOutcome(
        (form.getValues("skills") ?? []).map((item) => item.name),
        skill,
      )
      if (outcome !== "added") return outcome === "too_long" ? "empty" : outcome
      skills.append({ name: skill, origin }, { shouldFocus: false })
      return "added"
    },
    [form, skills],
  )

  const reset = () => {
    setError(null)
    form.reset(profile.values())
  }

  const save = async (patch: (current: ProfileValues, edited: ProfessionalProfileInput) => ProfileValues) => {
    setError(null)
    const result = await profile.save((current) => patch(current, form.getValues()))
    if (result.ok) return true
    setError(result.error)
    for (const [path, code] of Object.entries(result.issues)) {
      form.setError(path as FieldPath<ProfessionalProfileInput>, { type: "server", message: code })
    }
    return false
  }

  return {
    form,
    skills,
    languages,
    addSkill,
    reset,
    save,
    error,
    isPending: profile.isPending,
    isDirty: form.formState.isDirty,
  }
}

export type ProfileSectionForm = ReturnType<typeof useProfileSectionForm>
