const SECOND = 1
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const AUTH_APP_NAME = "Scout."

export const AUTH_COOKIE_PREFIX = "scout"

export const AUTH_SOCIAL_PROVIDERS = ["google", "github"] as const

export type AuthSocialProvider = (typeof AUTH_SOCIAL_PROVIDERS)[number]

export const AUTH_SESSION = {
  expiresIn: 7 * DAY,
  updateAge: DAY,
  freshAge: HOUR,
  cookieCacheMaxAge: 5 * MINUTE,
} as const

export const AUTH_RATE_LIMIT = {
  window: MINUTE,
  max: 100,
  customRules: {
    "/sign-in/social": { window: MINUTE, max: 10 },
    "/email-otp/send-verification-otp": { window: MINUTE, max: 3 },
    "/sign-in/email-otp": { window: MINUTE, max: 5 },
    "/sign-in/email": { window: MINUTE, max: 5 },
    "/email-otp/request-password-reset": { window: MINUTE, max: 3 },
    "/email-otp/reset-password": { window: MINUTE, max: 5 },
    "/change-password": { window: MINUTE, max: 5 },
    "/callback/*": { window: MINUTE, max: 10 },
    "/link-social": { window: MINUTE, max: 5 },
    "/unlink-account": { window: MINUTE, max: 5 },
    "/revoke-sessions": { window: MINUTE, max: 5 },
    "/revoke-other-sessions": { window: MINUTE, max: 5 },
    "/delete-user": { window: HOUR, max: 3 },
  },
} as const

export const AUTH_OTP_PURPOSES = ["sign-in", "forget-password"] as const

export type AuthOtpPurpose = (typeof AUTH_OTP_PURPOSES)[number]

export const AUTH_EMAIL_OTP = {
  length: 6,
  expiresIn: 5 * MINUTE,
  allowedAttempts: 3,
} as const

export const AUTH_PASSWORD = {
  minLength: 12,
  maxLength: 128,
} as const

export const AUTH_DISABLED_PATHS = [
  "/email-otp/check-verification-otp",
  "/email-otp/verify-email",
  "/forget-password/email-otp",
  "/sign-up/email",
  "/request-password-reset",
  "/reset-password",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
]
