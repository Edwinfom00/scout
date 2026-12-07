"use client"

import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { useResendCode } from "@/modules/identity/hooks/use-resend-code"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"

type ResendCodeButtonProps = ReturnType<typeof useResendCode>

export function ResendCodeButton({ resend, isPending, secondsLeft, canResend, error, wasResent }: ResendCodeButtonProps) {
  const t = useTranslations("auth.verifyCode")

  function resendLabel() {
    if (isPending) return t("resending")
    if (secondsLeft > 0) return t("resendIn", { seconds: secondsLeft })
    return t("resend")
  }

  return (
    <div className="flex flex-col gap-3">
      <AuthFormMessage message={error} />
      <FormMessage message={wasResent ? t("resent") : null} variant="success" />
      <p className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-muted-foreground">
        {t("resendPrompt")}
        <Button
          type="button"
          variant="link"
          className="h-auto px-1 py-0 font-medium tabular-nums"
          disabled={!canResend}
          aria-live="polite"
          onClick={resend}
        >
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {resendLabel()}
        </Button>
      </p>
    </div>
  )
}
