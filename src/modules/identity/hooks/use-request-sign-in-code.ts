"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { sendSignInCode } from "@/modules/identity/client/auth-requests"
import { requestSignInCodeSchema } from "@/modules/identity/validators/request-code"

type UseRequestSignInCodeOptions = {
  onSent: (recipient: { email: string }) => void
}

export function useRequestSignInCode({ onSent }: UseRequestSignInCodeOptions) {
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(requestSignInCodeSchema),
    defaultValues: { email: "" },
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

      onSent({ email: values.email })
    })
  })

  return { form, onSubmit, isPending, formError }
}
