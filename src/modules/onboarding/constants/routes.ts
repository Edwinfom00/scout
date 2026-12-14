export const ONBOARDING_ROUTES = {
  onboarding: "/onboarding",
  policy: "/onboarding/policy",
} as const

export function policyFileRoute(versionId: string) {
  return `/api/delegation/policies/${encodeURIComponent(versionId)}`
}

export function agreementFileRoute(version: string) {
  return `/api/consent/agreements/${encodeURIComponent(version)}`
}
