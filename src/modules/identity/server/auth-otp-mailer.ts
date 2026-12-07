import "server-only"
import { EMAIL_TEMPLATE, sendEmail } from "@/lib/email"
import { AUTH_EMAIL_OTP, type AuthOtpPurpose } from "@/modules/identity/constants/auth"

export type AuthOtpMessage = {
  email: string
  otp: string
  purpose: AuthOtpPurpose
}

export type AuthOtpMailer = (message: AuthOtpMessage) => Promise<void>

export class AuthOtpMailerUnavailableError extends Error {
  constructor() {
    super("No email sender is configured for authentication codes")
    this.name = "AuthOtpMailerUnavailableError"
  }
}

export const unavailableOtpMailer: AuthOtpMailer = async () => {
  throw new AuthOtpMailerUnavailableError()
}

export const developmentConsoleOtpMailer: AuthOtpMailer = async ({ email, otp, purpose }) => {
  console.info(JSON.stringify({ type: "auth.otp.development_delivery", purpose, email, otp }))
}

const OTP_EMAIL_TEMPLATE = {
  "sign-in": EMAIL_TEMPLATE.SignInCode,
  "forget-password": EMAIL_TEMPLATE.PasswordResetCode,
} as const satisfies Record<AuthOtpPurpose, string>

const SECONDS_PER_MINUTE = 60

export const resendOtpMailer: AuthOtpMailer = async ({ email, otp, purpose }) => {
  await sendEmail(OTP_EMAIL_TEMPLATE[purpose], {
    to: email,
    props: {
      code: otp,
      email,
      expiresInMinutes: AUTH_EMAIL_OTP.expiresIn / SECONDS_PER_MINUTE,
    },
  })
}

export type OtpMailerContext = {
  nodeEnv: string | undefined
  emailConfigured: boolean
}

export function resolveOtpMailer({ nodeEnv, emailConfigured }: OtpMailerContext): AuthOtpMailer {
  if (emailConfigured) {
    return resendOtpMailer
  }
  return nodeEnv === "development" ? developmentConsoleOtpMailer : unavailableOtpMailer
}
