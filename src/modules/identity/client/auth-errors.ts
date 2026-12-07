import type { AuthErrorMessage, AuthResult } from "@/modules/identity/@types"
import { AUTH_ERROR_MESSAGES } from "@/modules/identity/constants/messages"

export type AuthClientError = {
  code?: string
  status?: number
}

const RATE_LIMITED_STATUS = 429

const AUTH_CODE_MESSAGES: Partial<Record<string, AuthErrorMessage>> = {
  INVALID_EMAIL_OR_PASSWORD: AUTH_ERROR_MESSAGES.invalidCredentials,
  INVALID_OTP: AUTH_ERROR_MESSAGES.invalidOtp,
  OTP_EXPIRED: AUTH_ERROR_MESSAGES.expiredOtp,
  TOO_MANY_ATTEMPTS: AUTH_ERROR_MESSAGES.tooManyAttempts,
  PASSWORD_TOO_SHORT: AUTH_ERROR_MESSAGES.passwordTooShort,
  PASSWORD_TOO_LONG: AUTH_ERROR_MESSAGES.passwordTooLong,
}

export function toAuthErrorMessage(
  error: AuthClientError,
  fallback: AuthErrorMessage = AUTH_ERROR_MESSAGES.generic,
): AuthErrorMessage {
  if (error.status === RATE_LIMITED_STATUS) return AUTH_ERROR_MESSAGES.rateLimited
  return (error.code && AUTH_CODE_MESSAGES[error.code]) || fallback
}

type AuthClientResponse = {
  error: AuthClientError | null
}

export async function runAuthRequest(
  request: () => Promise<AuthClientResponse>,
  fallback?: AuthErrorMessage,
): Promise<AuthResult> {
  try {
    const { error } = await request()
    if (error) return { ok: false, message: toAuthErrorMessage(error, fallback) }
    return { ok: true }
  } catch {
    return { ok: false, message: AUTH_ERROR_MESSAGES.network }
  }
}
