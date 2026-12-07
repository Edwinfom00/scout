"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { sendPasswordResetCode } from "@/modules/identity/client/auth-requests"
import { forgotPasswordSchema } from "@/modules/identity/validators/reset-password"

type UseForgotPasswordOptions = {
  onSent: (recipient: { email: string }) => void
}

export function useForgotPassword({ onSent }: UseForgotPasswordOptions) {
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      const result = await sendPasswordResetCode(values.email)
      if (!result.ok) {
        setFormError(result.message)
        return
      }

      onSent({ email: values.email })
    })
  })

  return { form, onSubmit, isPending, formError }
}
