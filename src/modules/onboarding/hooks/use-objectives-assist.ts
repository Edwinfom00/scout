"use client"

import { useState, useTransition } from "react"
import { useLocale } from "next-intl"
import type { ObjectivesSuggestion } from "@/modules/targeting/@types"
import type { ProfileAssistError } from "@/modules/onboarding/@types"
import type { CareerObjectivesDraftValues } from "@/modules/onboarding/hooks/career-objectives-draft"
import { suggestCareerObjectivesStage } from "@/modules/onboarding/server/actions"

export function assistExclusions(values: CareerObjectivesDraftValues) {
  return {
    titles: values.roles.flatMap((role) => [role.title, ...role.alternativeTitles]).filter((title) => title.trim() !== ""),
    industries: [...values.industries, ...values.exclusions.industries],
    skills: values.skills,
  }
}

export function useObjectivesAssist() {
  const locale = useLocale()
  const [isPending, startTransition] = useTransition()
  const [suggestion, setSuggestion] = useState<ObjectivesSuggestion | null>(null)
  const [error, setError] = useState<ProfileAssistError | null>(null)

  const request = (values: CareerObjectivesDraftValues) => {
    setError(null)
    startTransition(async () => {
      try {
        const result = await suggestCareerObjectivesStage({
          language: locale === "fr" ? "fr" : "en",
          exclude: assistExclusions(values),
        })
        if (result.ok) setSuggestion(result.value)
        else setError(result.error)
      } catch {
        setError("assist_unavailable")
      }
    })
  }

  const dismissRole = (title: string) =>
    setSuggestion((current) => current && { ...current, roles: current.roles.filter((role) => role.title !== title) })

  return { isPending, suggestion, error, request, dismissRole, reset: () => setSuggestion(null) }
}

export type ObjectivesAssist = ReturnType<typeof useObjectivesAssist>
