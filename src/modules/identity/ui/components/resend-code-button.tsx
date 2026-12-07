"use client"

import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { VERIFY_CODE_COPY } from "@/modules/identity/constants/copy"
import type { useResendCode } from "@/modules/identity/hooks/use-resend-code"

type ResendCodeButtonProps = ReturnType<typeof useResendCode>

function resendLabel(isPending: boolean, secondsLeft: number) {
  if (isPending) return VERIFY_CODE_COPY.resending
  if (secondsLeft > 0) return VERIFY_CODE_COPY.resendIn(secondsLeft)
  return VERIFY_CODE_COPY.resend
}

export function ResendCodeButton({ resend, isPending, secondsLeft, canResend, error, wasResent }: ResendCodeButtonProps) {
  return (
    <div className="flex flex-col gap-3">
      <FormMessage message={error} />
      <FormMessage message={wasResent ? VERIFY_CODE_COPY.resent : null} variant="success" />
      <p className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-muted-foreground">
        {VERIFY_CODE_COPY.resendPrompt}
        <Button
          type="button"
          variant="link"
          className="h-auto px-1 py-0 font-medium tabular-nums"
          disabled={!canResend}
          aria-live="polite"
          onClick={resend}
        >
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {resendLabel(isPending, secondsLeft)}
        </Button>
      </p>
    </div>
  )
}
