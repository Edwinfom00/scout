import { Suspense } from "react"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { AuthErrorState } from "@/modules/identity/ui/components/auth-error-state"
import { AuthFormSkeleton } from "@/modules/identity/ui/components/auth-form-skeleton"
import { SignInView } from "@/modules/identity/ui/views/sign-in-view"

export default function Page({ searchParams }: PageProps<"/[locale]/sign-in">) {
  return (
    <ErrorBoundary fallback={<AuthErrorState />}>
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <SignInView searchParams={searchParams} />
      </Suspense>
    </ErrorBoundary>
  )
}
