import "server-only"
import type { EmailOTPOptions } from "better-auth/plugins/email-otp"
import { AUTH_OTP_PURPOSES, type AuthOtpPurpose } from "@/modules/identity/constants/auth"
import type { AuthSecurityEventSink } from "@/modules/identity/server/auth-events"
import type { AuthOtpMailer } from "@/modules/identity/server/auth-otp-mailer"

type SendVerificationOtp = EmailOTPOptions["sendVerificationOTP"]

function isAuthOtpPurpose(type: string): type is AuthOtpPurpose {
  return (AUTH_OTP_PURPOSES as readonly string[]).includes(type)
}

export function createSendVerificationOtp(
  mailer: AuthOtpMailer,
  emit: AuthSecurityEventSink,
): SendVerificationOtp {
  return async ({ email, otp, type }) => {
    if (!isAuthOtpPurpose(type)) {
      await emit({ type: "auth.otp.refused", reason: "unsupported_purpose" })
      return
    }

    try {
      await mailer({ email, otp, purpose: type })
    } catch (error) {
      await emit({ type: "auth.otp.delivery_failed", purpose: type })
      throw error
    }

    await emit({ type: "auth.otp.sent", purpose: type })
  }
}
