"use client"

import { FormMessage } from "@/components/shared/form-message"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { useAuthErrorText } from "@/modules/identity/hooks/use-auth-messages"

type AuthFormMessageProps = {
  message: AuthErrorMessage | null
}

export function AuthFormMessage({ message }: AuthFormMessageProps) {
  const errorText = useAuthErrorText()
  return <FormMessage message={errorText(message)} />
}
