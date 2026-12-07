"use client"

import { useEffect, useState, useTransition } from "react"
import type { AuthErrorMessage, AuthResult } from "@/modules/identity/@types"
import { OTP_RESEND_COOLDOWN_SECONDS } from "@/modules/identity/constants/limits"

type UseResendCodeOptions = {
  send: () => Promise<AuthResult>
}

export function useResendCode({ send }: UseResendCodeOptions) {
  const [isPending, startTransition] = useTransition()
  const [secondsLeft, setSecondsLeft] = useState(OTP_RESEND_COOLDOWN_SECONDS)
  const [error, setError] = useState<AuthErrorMessage | null>(null)
  const [wasResent, setWasResent] = useState(false)

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timeout = setTimeout(() => setSecondsLeft((value) => value - 1), 1000)
    return () => clearTimeout(timeout)
  }, [secondsLeft])

  function resend() {
    setError(null)
    setWasResent(false)
    startTransition(async () => {
      const result = await send()
      if (!result.ok) {
        setError(result.message)
        return
      }

      setWasResent(true)
      setSecondsLeft(OTP_RESEND_COOLDOWN_SECONDS)
    })
  }

  return {
    resend,
    isPending,
    secondsLeft,
    canResend: secondsLeft <= 0 && !isPending,
    error,
    wasResent,
  }
}
