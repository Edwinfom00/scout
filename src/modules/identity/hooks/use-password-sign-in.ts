"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { signInWithPassword } from "@/modules/identity/client/auth-requests"
import { useCompleteSignIn } from "@/modules/identity/hooks/use-complete-sign-in"
import { passwordSignInSchema } from "@/modules/identity/validators/password-sign-in"

export function usePasswordSignIn() {
  const completeSignIn = useCompleteSignIn()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(passwordSignInSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      const result = await signInWithPassword(values.email, values.password)
      if (!result.ok) {
        setFormError(result.message)
        form.resetField("password")
        return
      }

      completeSignIn()
    })
  })

  return { form, onSubmit, isPending, formError }
}
