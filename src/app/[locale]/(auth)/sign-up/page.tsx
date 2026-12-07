import { Suspense } from "react"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { AuthErrorState } from "@/modules/identity/ui/components/auth-error-state"
import { AuthFormSkeleton } from "@/modules/identity/ui/components/auth-form-skeleton"
import { SignUpView } from "@/modules/identity/ui/views/sign-up-view"

export default function Page() {
  return (
    <ErrorBoundary fallback={<AuthErrorState />}>
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <SignUpView />
      </Suspense>
    </ErrorBoundary>
  )
}
