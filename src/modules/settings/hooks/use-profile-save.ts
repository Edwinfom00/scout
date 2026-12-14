"use client"

import { useTransition } from "react"
import { useRouter } from "@/i18n/navigation"
import { confirmProfessionalProfile } from "@/modules/onboarding/server/actions"
import type { ProfileFacts } from "@/modules/professional-profile/@types"
import { toProfileValues, type ProfileValues } from "@/modules/settings/hooks/profile-values"

export type ProfileSaveError = "invalid_input" | "unauthenticated" | "store_unavailable" | "generic"

export type ProfileSaveResult =
  | { ok: true }
  | { ok: false; error: ProfileSaveError; issues: Readonly<Record<string, string>> }

export function useProfileSave(facts: ProfileFacts | null) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const save = (patch: (values: ProfileValues) => ProfileValues) =>
    new Promise<ProfileSaveResult>((resolve) => {
      startTransition(async () => {
        try {
          const result = await confirmProfessionalProfile(patch(toProfileValues(facts)))
          if (result.ok) {
            router.refresh()
            resolve({ ok: true })
            return
          }
          resolve({ ok: false, error: result.error, issues: result.error === "invalid_input" ? result.issues : {} })
        } catch {
          resolve({ ok: false, error: "generic", issues: {} })
        }
      })
    })

  return { save, isPending, values: () => toProfileValues(facts) }
}

export type ProfileSave = ReturnType<typeof useProfileSave>
