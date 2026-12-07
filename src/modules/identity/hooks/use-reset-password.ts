"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "@/i18n/navigation"
import { useForm } from "react-hook-form"
import type { AuthErrorMessage } from "@/modules/identity/@types"
import { resetPasswordWithCode } from "@/modules/identity/client/auth-requests"
import {
  AUTH_ROUTES,
  AUTH_STATUS,
  AUTH_STATUS_PARAM,
  withSearchParam,
} from "@/modules/identity/constants/routes"
import { resetPasswordSchema } from "@/modules/identity/validators/reset-password"

type UseResetPasswordOptions = {
  email: string
}

export function useResetPassword({ email }: UseResetPasswordOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AuthErrorMessage | null>(null)

  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { otp: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      const result = await resetPasswordWithCode(email, values.otp, values.password)
      if (!result.ok) {
        setFormError(result.message)
        form.resetField("otp")
        return
      }

      router.replace(withSearchParam(AUTH_ROUTES.signIn, AUTH_STATUS_PARAM, AUTH_STATUS.passwordReset))
    })
  })

  return { form, onSubmit, isPending, formError }
}
