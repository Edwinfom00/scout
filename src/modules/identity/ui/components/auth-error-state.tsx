"use client"

import Link from "next/link"
import { useEffect } from "react"
import { RotateCwIcon } from "lucide-react"
import { useErrorBoundary } from "@/components/shared/error-boundary"
import { Button } from "@/components/ui/button"
import { AUTH_SHARED_COPY, AUTH_STATE_COPY } from "@/modules/identity/constants/copy"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import { AuthHeader } from "@/modules/identity/ui/components/auth-header"

export function AuthErrorState() {
  const boundary = useErrorBoundary()

  useEffect(() => {
    if (boundary?.error) console.error("[identity:view]", boundary.error)
  }, [boundary?.error])

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader
        eyebrow={AUTH_STATE_COPY.errorEyebrow}
        title={AUTH_STATE_COPY.errorTitle}
        description={AUTH_STATE_COPY.errorDescription}
      />
      <div className="flex flex-col gap-2">
        {boundary ? (
          <Button type="button" className="h-10 w-full rounded-md" onClick={() => boundary.retry()}>
            <RotateCwIcon data-icon="inline-start" />
            {AUTH_STATE_COPY.retry}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          className="h-10 w-full rounded-md"
          nativeButton={false}
          render={<Link href={AUTH_ROUTES.signIn} />}
        >
          {AUTH_SHARED_COPY.backToSignIn}
        </Button>
      </div>
    </div>
  )
}
