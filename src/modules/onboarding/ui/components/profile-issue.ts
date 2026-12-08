"use client"

import { useTranslations } from "next-intl"
import type { ProfileIssue } from "@/modules/professional-profile/@types"

export function useProfileIssueMessage() {
  const t = useTranslations("onboarding.profile.issues")
  return (message: string | undefined) => (message ? t(message as ProfileIssue) : undefined)
}
