"use client"

import { FieldError } from "@/components/ui/field"
import { useAuthValidationText } from "@/modules/identity/hooks/use-auth-messages"

type AuthFieldErrorProps = {
  error?: { message?: string }
}

export function AuthFieldError({ error }: AuthFieldErrorProps) {
  const validationText = useAuthValidationText()
  return <FieldError errors={[error && { message: validationText(error.message) }]} />
}
