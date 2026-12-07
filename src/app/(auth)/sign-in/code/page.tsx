import { Suspense } from "react"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { AuthErrorState } from "@/modules/identity/ui/components/auth-error-state"
import { AuthFormSkeleton } from "@/modules/identity/ui/components/auth-form-skeleton"
import { SignInCodeView } from "@/modules/identity/ui/views/sign-in-code-view"

export default function Page() {
  return (
    <ErrorBoundary fallback={<AuthErrorState />}>
      <Suspense fallback={<AuthFormSkeleton fields={1} />}>
        <SignInCodeView />
      </Suspense>
    </ErrorBoundary>
  )
}
