import "server-only"
import type { AuthOtpPurpose } from "@/modules/identity/constants/auth"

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

export function resolveOtpMailer(nodeEnv: string | undefined): AuthOtpMailer {
  return nodeEnv === "development" ? developmentConsoleOtpMailer : unavailableOtpMailer
}
