"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { PersonaChoices, PersonaField } from "@/modules/agent-persona/@types"
import { personaChoicesSchema, type PersonaChoicesInput } from "@/modules/agent-persona/validators/persona"
import type { PersonaOverview, PersonaStageError } from "@/modules/onboarding/@types"
import { confirmAgentPersona } from "@/modules/onboarding/server/actions"

type FormError = PersonaStageError | "generic"

type UseConfirmPersonaOptions = Pick<PersonaOverview, "current" | "catalog"> & {
  onConfirmed?: () => void
}

function initialChoices({ current, catalog }: Pick<PersonaOverview, "current" | "catalog">): PersonaChoicesInput {
  if (current === null) return { ...catalog.defaults }
  const known = <T extends string>(value: string, options: readonly T[], fallback: T): T =>
    (options as readonly string[]).includes(value) ? (value as T) : fallback

  return {
    displayName: current.displayName,
    avatarKey: known(
      current.avatarKey,
      catalog.avatars.map((avatar) => avatar.key),
      catalog.defaults.avatarKey,
    ),
    accentColorKey: known(
      current.accentColorKey,
      catalog.accentColors.map((color) => color.key),
      catalog.defaults.accentColorKey,
    ),
    personalityPresetKey: known(
      current.personalityPresetKey,
      catalog.personalityPresets,
      catalog.defaults.personalityPresetKey,
    ),
    conversationLanguage: known(
      current.conversationLanguage,
      catalog.conversationLanguages,
      catalog.defaults.conversationLanguage,
    ),
  }
}

export function useConfirmPersona({ current, catalog, onConfirmed }: UseConfirmPersonaOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<FormError | null>(null)

  const form = useForm<PersonaChoicesInput, unknown, PersonaChoices>({
    resolver: zodResolver(personaChoicesSchema),
    defaultValues: initialChoices({ current, catalog }),
    mode: "onTouched",
  })

  const values = useWatch({ control: form.control }) as PersonaChoicesInput

  const shuffle = () => {
    const pick = <T extends string>(options: readonly T[], current: string | undefined) => {
      const others = options.filter((option) => option !== current)
      const pool = others.length > 0 ? others : options
      return pool[Math.floor(Math.random() * pool.length)]
    }
    const choices = form.getValues()
    const options = { shouldDirty: true, shouldValidate: true }
    setFormError(null)
    form.setValue("avatarKey", pick(catalog.avatars.map((avatar) => avatar.key), choices.avatarKey), options)
    form.setValue("accentColorKey", pick(catalog.accentColors.map((color) => color.key), choices.accentColorKey), options)
    form.setValue("personalityPresetKey", pick(catalog.personalityPresets, choices.personalityPresetKey), options)
  }

  const resetToDefaults = () => {
    setFormError(null)
    form.reset({ ...catalog.defaults }, { keepDefaultValues: true })
  }

  const onSubmit = form.handleSubmit((choices) => {
    setFormError(null)
    startTransition(async () => {
      try {
        const result = await confirmAgentPersona(choices)
        if (result.ok) {
          onConfirmed?.()
          router.refresh()
          return
        }
        if (result.error === "invalid_input") {
          const issues = Object.entries(result.issues)
          if (issues.length === 0) setFormError("invalid_input")
          for (const [field, issue] of issues) {
            form.setError(field as PersonaField, { type: "server", message: issue })
          }
          return
        }
        setFormError(result.error)
      } catch {
        setFormError("generic")
      }
    })
  })

  return { form, values, onSubmit, isPending, formError, resetToDefaults, shuffle, catalog }
}
