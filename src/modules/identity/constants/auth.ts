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
    "/callback/*": { window: MINUTE, max: 10 },
    "/link-social": { window: MINUTE, max: 5 },
    "/unlink-account": { window: MINUTE, max: 5 },
    "/revoke-sessions": { window: MINUTE, max: 5 },
    "/revoke-other-sessions": { window: MINUTE, max: 5 },
    "/delete-user": { window: HOUR, max: 3 },
  },
} as const
