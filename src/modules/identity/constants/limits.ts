import { AUTH_EMAIL_OTP, AUTH_PASSWORD } from "./auth"

export const NAME_MAX_LENGTH = 80

export const EMAIL_MAX_LENGTH = 254

export const OTP_RESEND_COOLDOWN_SECONDS = 30

export const OTP_LENGTH = AUTH_EMAIL_OTP.length

export const OTP_EXPIRES_IN_MINUTES = AUTH_EMAIL_OTP.expiresIn / 60

export const PASSWORD_MIN_LENGTH = AUTH_PASSWORD.minLength

export const PASSWORD_MAX_LENGTH = AUTH_PASSWORD.maxLength
