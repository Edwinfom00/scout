export const AUTH_ROUTES = {
  signIn: "/sign-in",
  signInWithCode: "/sign-in/code",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  afterSignIn: "/",
} as const

export const AUTH_EMAIL_PARAM = "email"

export const AUTH_STATUS_PARAM = "status"

export const AUTH_ERROR_PARAM = "error"

export const AUTH_STATUS = {
  passwordReset: "password-reset",
} as const

export function withSearchParam(path: string, key: string, value: string) {
  return `${path}?${new URLSearchParams({ [key]: value }).toString()}`
}
