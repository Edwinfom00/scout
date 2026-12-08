import "server-only"
import { getLocale } from "next-intl/server"
import { redirect } from "@/i18n/navigation"
import { getLegalDocumentForReview, getMyConsentStatus } from "@/modules/consent/server/queries"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { BASE_NOTICE_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"
import {
  deriveOnboardingProgress,
  toBaseNoticeState,
} from "@/modules/onboarding/server/onboarding-progress"

export class OnboardingStateUnavailableError extends Error {
  constructor() {
    super("Onboarding state is unavailable")
    this.name = "OnboardingStateUnavailableError"
  }
}

function firstNameOf(name: string | null | undefined) {
  const first = name?.trim().split(/\s+/)[0]
  return first ? first : null
}

export async function getOnboardingOverview(): Promise<OnboardingOverview> {
  const session = await getCurrentSession()
  if (!session) {
    return redirect({ href: AUTH_ROUTES.signIn, locale: await getLocale() })
  }

  const statuses = await getMyConsentStatus()
  if (!statuses.ok) throw new OnboardingStateUnavailableError()

  const noticeStatus = statuses.value.find(
    (status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND,
  )
  const noticeState = toBaseNoticeState(noticeStatus?.state ?? "not_accepted")
  const document = getLegalDocumentForReview(BASE_NOTICE_DOCUMENT_KIND)

  return {
    firstName: firstNameOf(session.user.name),
    progress: deriveOnboardingProgress(noticeState),
    noticeState,
    acknowledgement:
      noticeState === "acknowledged" && noticeStatus?.acceptance
        ? {
            version: noticeStatus.acceptance.documentVersion,
            acknowledgedAt: noticeStatus.acceptance.acceptedAt,
          }
        : null,
    notice: document && {
      title: document.title,
      version: document.version,
      contentHash: document.contentHash,
      isDraft: document.status === "draft",
      language: document.language,
      preamble: document.preamble,
      sections: document.sections,
      requiredAcknowledgements: document.requiredAcknowledgements,
    },
  }
}

export async function redirectToStart(): Promise<never> {
  const session = await getCurrentSession()
  const href = session ? ONBOARDING_ROUTES.onboarding : AUTH_ROUTES.signIn
  return redirect({ href, locale: await getLocale() })
}
