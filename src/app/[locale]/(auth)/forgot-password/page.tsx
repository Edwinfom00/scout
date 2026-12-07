import { Suspense } from "react"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { AuthErrorState } from "@/modules/identity/ui/components/auth-error-state"
import { AuthFormSkeleton } from "@/modules/identity/ui/components/auth-form-skeleton"
import { ForgotPasswordView } from "@/modules/identity/ui/views/forgot-password-view"

export default function Page() {
  return (
    <ErrorBoundary fallback={<AuthErrorState />}>
      <Suspense fallback={<AuthFormSkeleton fields={1} />}>
        <ForgotPasswordView />
      </Suspense>
    </ErrorBoundary>
  )
}
