"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { sendSignInCode } from "@/modules/identity/client/auth-requests"
import { requestSignUpCodeSchema } from "@/modules/identity/validators/request-code"

type UseRequestSignUpCodeOptions = {
  onSent: (recipient: { email: string; name: string }) => void
}

export function useRequestSignUpCode({ onSent }: UseRequestSignUpCodeOptions) {
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(requestSignUpCodeSchema),
    defaultValues: { name: "", email: "" },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      const result = await sendSignInCode(values.email)
      if (!result.ok) {
        setFormError(result.message)
        return
      }

      onSent({ email: values.email, name: values.name })
    })
  })

  return { form, onSubmit, isPending, formError }
}
