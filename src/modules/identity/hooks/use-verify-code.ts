"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { signInWithCode } from "@/modules/identity/client/auth-requests"
import { useCompleteSignIn } from "@/modules/identity/hooks/use-complete-sign-in"
import { verifyCodeSchema, type VerifyCodeValues } from "@/modules/identity/validators/verify-code"

type UseVerifyCodeOptions = {
  email: string
  name?: string
}

export function useVerifyCode({ email, name }: UseVerifyCodeOptions) {
  const completeSignIn = useCompleteSignIn()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { otp: "" },
    mode: "onSubmit",
  })
  const code = useWatch({ control: form.control, name: "otp" })

  function verify(values: VerifyCodeValues) {
    setFormError(null)
    startTransition(async () => {
      const result = await signInWithCode(email, values.otp, name)
      if (!result.ok) {
        setFormError(result.message)
        form.setValue("otp", "")
        form.setError("otp", { type: "server" }, { shouldFocus: true })
        return
      }

      completeSignIn()
    })
  }

  const onSubmit = form.handleSubmit(verify)

  function onCodeChange(value: string) {
    if (formError) setFormError(null)
    form.clearErrors("otp")
    form.setValue("otp", value, { shouldDirty: true })
  }

  function onCodeComplete() {
    if (!isPending) void onSubmit()
  }

  return { form, onSubmit, isPending, formError, code, onCodeChange, onCodeComplete }
}
