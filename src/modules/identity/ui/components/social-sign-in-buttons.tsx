"use client"

import { FormMessage } from "@/components/shared/form-message"
import { SocialProviderIcon } from "@/components/shared/social-provider-icon"
import { Button } from "@/components/ui/button"
import { FieldSeparator } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { AUTH_SOCIAL_PROVIDERS } from "@/modules/identity/constants/auth"
import { AUTH_SHARED_COPY } from "@/modules/identity/constants/copy"
import { useSocialSignIn } from "@/modules/identity/hooks/use-social-sign-in"

export function SocialSignInButtons() {
  const { signInWith, isPending, pendingProvider, error } = useSocialSignIn()

  return (
    <div className="flex flex-col gap-6">
      <FormMessage message={error} />
      <div className="grid grid-cols-2 gap-3">
        {AUTH_SOCIAL_PROVIDERS.map((provider) => {
          const isProviderPending = pendingProvider === provider
          return (
            <Button
              key={provider}
              type="button"
              variant="outline"
              className="h-10 rounded-md"
              disabled={isPending}
              aria-busy={isProviderPending}
              onClick={() => signInWith(provider)}
            >
              {isProviderPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SocialProviderIcon provider={provider} data-icon="inline-start" />
              )}
              {isProviderPending ? AUTH_SHARED_COPY.socialPending : AUTH_SHARED_COPY.providers[provider]}
            </Button>
          )
        })}
      </div>
      <FieldSeparator>{AUTH_SHARED_COPY.socialDivider}</FieldSeparator>
    </div>
  )
}
