"use client"

import { useCallback, useEffect, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useFieldArray, useForm, type FieldPath } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { ProfileOverview, ProfileStageError } from "@/modules/onboarding/@types"
import { PROFILE_ISSUE_SUMMARY_ID } from "@/modules/onboarding/constants/messages"
import { applyCvImport, type CvReviewItem } from "@/modules/onboarding/hooks/cv-import-merge"
import { toProfileInput, withAllSections } from "@/modules/onboarding/hooks/profile-entry-values"
import { draftFor, useProfileDraftStore } from "@/modules/onboarding/hooks/use-profile-draft-store"
import { confirmProfessionalProfile } from "@/modules/onboarding/server/actions"
import type { CvImportProposal, FactOrigin } from "@/modules/professional-profile/@types"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import {
  professionalProfileSchema,
  type CertificationInput,
  type EducationInput,
  type ExperienceInput,
  type ProjectInput,
  type ProfessionalProfileInput,
  type ProfessionalProfileValues,
} from "@/modules/professional-profile/validators/profile"

type FormError = ProfileStageError | "generic"

type UseConfirmProfileOptions = Pick<ProfileOverview, "current" | "draftKey"> & {
  onConfirmed?: () => void
}

const AUTOSAVE_DELAY_MS = 400

function revealIssueSummary() {
  requestAnimationFrame(() => {
    const summary = document.getElementById(PROFILE_ISSUE_SUMMARY_ID)
    summary?.scrollIntoView({ block: "center", behavior: "smooth" })
    summary?.focus({ preventScroll: true })
  })
}

function foldSkill(name: string) {
  return name.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase()
}

export function useConfirmProfile({ current, draftKey, onConfirmed }: UseConfirmProfileOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<FormError | null>(null)
  const [restoredAt, setRestoredAt] = useState<Date | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const baseVersion = current?.version ?? null
  const saveDraft = useProfileDraftStore((state) => state.saveDraft)
  const clearDraft = useProfileDraftStore((state) => state.clearDraft)

  const form = useForm<ProfessionalProfileInput, unknown, ProfessionalProfileValues>({
    resolver: zodResolver(professionalProfileSchema),
    defaultValues: toProfileInput(current?.facts ?? null),
    mode: "onTouched",
    shouldFocusError: false,
  })

  const experiences = useFieldArray({ control: form.control, name: "experiences", keyName: "fieldKey" })
  const education = useFieldArray({ control: form.control, name: "education", keyName: "fieldKey" })
  const skills = useFieldArray({ control: form.control, name: "skills", keyName: "fieldKey" })
  const projects = useFieldArray({ control: form.control, name: "projects", keyName: "fieldKey" })
  const languages = useFieldArray({ control: form.control, name: "languages", keyName: "fieldKey" })
  const certifications = useFieldArray({ control: form.control, name: "certifications", keyName: "fieldKey" })
  const links = useFieldArray({ control: form.control, name: "links", keyName: "fieldKey" })

  useEffect(() => {
    let cancelled = false
    Promise.resolve(useProfileDraftStore.persist.rehydrate()).then(() => {
      if (cancelled) return
      const stored = useProfileDraftStore.getState().draft
      const draft = draftFor(stored, draftKey, baseVersion)
      if (stored !== null && draft === null) useProfileDraftStore.getState().clearDraft()
      if (draft !== null) {
        form.reset(withAllSections(draft.values), { keepDefaultValues: true })
        setRestoredAt(new Date(draft.savedAt))
      }
      setDraftReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [draftKey, baseVersion, form])

  useEffect(() => {
    if (!draftReady) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          saveDraft({ ownerKey: draftKey, baseVersion, values, savedAt: Date.now() })
        }, AUTOSAVE_DELAY_MS)
      },
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [draftReady, draftKey, baseVersion, form, saveDraft])

  const revalidateIfSubmitted = () => {
    if (form.formState.isSubmitted) void form.trigger()
  }

  const discardDraft = () => {
    clearDraft()
    setRestoredAt(null)
    setFormError(null)
    form.reset(toProfileInput(current?.facts ?? null))
  }

  const saveExperience = (values: ExperienceInput, index: number | null) => {
    if (index === null) experiences.append(values, { shouldFocus: false })
    else experiences.update(index, values)
    revalidateIfSubmitted()
  }

  const saveEducation = (values: EducationInput, index: number | null) => {
    if (index === null) education.append(values, { shouldFocus: false })
    else education.update(index, values)
    revalidateIfSubmitted()
  }

  const saveProject = (values: ProjectInput, index: number | null) => {
    if (index === null) projects.append(values, { shouldFocus: false })
    else projects.update(index, values)
    revalidateIfSubmitted()
  }

  const saveCertification = (values: CertificationInput, index: number | null) => {
    if (index === null) certifications.append(values, { shouldFocus: false })
    else certifications.update(index, values)
    revalidateIfSubmitted()
  }

  const applyImport = (proposal: CvImportProposal, items: readonly CvReviewItem[], selected: ReadonlySet<string>) => {
    const result = applyCvImport(withAllSections(form.getValues()), proposal, items, selected)
    form.reset(result.values, { keepDefaultValues: true })
    revalidateIfSubmitted()
    return result.added
  }

  const addSkill = useCallback(
    (name: string, origin: FactOrigin): "added" | "empty" | "duplicate" | "full" => {
      const trimmed = name.replace(/\s+/g, " ").trim().slice(0, PROFILE_LIMITS.skill)
      if (trimmed === "") return "empty"
      const existing = form.getValues("skills")
      if (existing.length >= PROFILE_LIMITS.skills) return "full"
      if (existing.some((skill) => foldSkill(skill.name) === foldSkill(trimmed))) return "duplicate"
      skills.append({ name: trimmed, origin }, { shouldFocus: false })
      return "added"
    },
    [form, skills],
  )

  const onSubmit = form.handleSubmit(() => {
    setFormError(null)
    const input = withAllSections(form.getValues())
    startTransition(async () => {
      try {
        const result = await confirmProfessionalProfile(input)
        if (result.ok) {
          clearDraft()
          onConfirmed?.()
          router.refresh()
          return
        }
        if (result.error === "invalid_input") {
          const issues = Object.entries(result.issues)
          if (issues.length === 0) setFormError("invalid_input")
          for (const [path, issue] of issues) {
            form.setError(path as FieldPath<ProfessionalProfileInput>, { type: "server", message: issue })
          }
          if (issues.length > 0) revealIssueSummary()
          return
        }
        setFormError(result.error)
      } catch {
        setFormError("generic")
      }
    })
  }, revealIssueSummary)

  return {
    form,
    experiences,
    education,
    skills,
    projects,
    languages,
    certifications,
    links,
    onSubmit,
    isPending,
    formError,
    saveExperience,
    saveEducation,
    saveProject,
    saveCertification,
    applyImport,
    addSkill,
    restoredAt,
    discardDraft,
  }
}

export type ConfirmProfile = ReturnType<typeof useConfirmProfile>
