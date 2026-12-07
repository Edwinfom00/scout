import {
  NAME_MAX_LENGTH,
  OTP_EXPIRES_IN_MINUTES,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./limits"

export const AUTH_VALIDATION_MESSAGES = {
  nameRequired: "Enter your name.",
  nameTooLong: `Use ${NAME_MAX_LENGTH} characters or fewer.`,
  emailInvalid: "Enter a valid email address.",
  passwordRequired: "Enter your password.",
  passwordTooShort: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
  passwordTooLong: `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`,
  passwordsDoNotMatch: "Passwords do not match.",
  otpInvalid: `Enter the ${OTP_LENGTH}-digit code.`,
} as const

export const AUTH_ERROR_MESSAGES = {
  invalidCredentials:
    "That email and password do not match. If you have never set a password, use an email code or reset your password.",
  invalidOtp: "That code is not correct. Check the email and try again.",
  expiredOtp: "That code has expired. Request a new one.",
  tooManyAttempts: "Too many wrong codes. Request a new one.",
  passwordTooShort: AUTH_VALIDATION_MESSAGES.passwordTooShort,
  passwordTooLong: AUTH_VALIDATION_MESSAGES.passwordTooLong,
  rateLimited: "Too many attempts. Wait a minute and try again.",
  socialSignInFailed: "We could not reach that provider. Try again.",
  socialCallbackFailed: "Sign-in with that provider did not complete. Try again or use your email.",
  network: "We could not reach Scout. Check your connection and try again.",
  generic: "Something went wrong. Try again.",
} as const

export const AUTH_SHARED_COPY = {
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  socialDivider: "or continue with email",
  socialPending: "Redirecting…",
  providers: {
    google: "Google",
    github: "GitHub",
  },
  backToSignIn: "Back to sign in",
  passwordReset: "Your password is set. Sign in with it now.",
} as const

export const SIGN_IN_COPY = {
  eyebrow: "Welcome back",
  title: "Your scout kept looking.",
  description: "Sign in to see what Scout found since your last visit.",
  passwordLabel: "Password",
  passwordPlaceholder: "Your password",
  forgotPassword: "Forgot password?",
  useCode: "Email me a sign-in code",
  submit: "Sign in",
  pending: "Signing in…",
  footerPrompt: "New to Scout?",
  footerAction: "Create an account",
} as const

export const SIGN_UP_COPY = {
  eyebrow: "Meet your scout",
  title: "Start your search, once.",
  description: "Create your account and Scout keeps looking for you from here on.",
  nameLabel: "Full name",
  namePlaceholder: "Ada Lovelace",
  submit: "Email me a code",
  pending: "Sending code…",
  footerPrompt: "Already have an account?",
  footerAction: "Sign in",
} as const

export const SIGN_IN_CODE_COPY = {
  eyebrow: "Passwordless",
  title: "Sign in with a code.",
  description: `We email you a ${OTP_LENGTH}-digit code. No password needed.`,
  submit: "Email me a code",
  pending: "Sending code…",
  footerPrompt: "Prefer your password?",
  footerAction: "Sign in with password",
} as const

export const VERIFY_CODE_COPY = {
  eyebrow: "Check your inbox",
  title: "Enter your code.",
  description: (email: string) => `We sent a ${OTP_LENGTH}-digit code to ${email}.`,
  codeLabel: "Verification code",
  codeHint: `The code expires in ${OTP_EXPIRES_IN_MINUTES} minutes.`,
  submit: "Continue",
  pending: "Checking…",
  resendPrompt: "No code?",
  resend: "Send a new one",
  resending: "Sending…",
  resendIn: (seconds: number) => `Send a new one in ${seconds}s`,
  resent: "A new code is on its way.",
  wrongEmail: "Use a different email",
} as const

export const FORGOT_PASSWORD_COPY = {
  eyebrow: "Password",
  title: "Set a new password.",
  description:
    "Forgot it, or never had one? We email you a code to set a new password.",
  submit: "Email me a code",
  pending: "Sending code…",
  footerPrompt: "Remembered it?",
  footerAction: "Sign in",
} as const

export const RESET_PASSWORD_COPY = {
  eyebrow: "Password",
  title: "Choose your password.",
  description: (email: string) =>
    `Enter the code we sent to ${email} and your new password. Every other session is signed out.`,
  passwordLabel: "New password",
  passwordPlaceholder: "At least 12 characters",
  passwordHint: `Use ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`,
  confirmPasswordLabel: "Confirm password",
  confirmPasswordPlaceholder: "Repeat your password",
  submit: "Set password",
  pending: "Saving…",
  missingEmailTitle: "Start from your email.",
  missingEmailDescription:
    "This page needs the email the code was sent to. Request a new code to continue.",
  requestCode: "Request a code",
} as const

export const AUTH_STATE_COPY = {
  errorEyebrow: "Something broke",
  errorTitle: "This page did not load.",
  errorDescription: "Try again. If it keeps happening, come back in a few minutes.",
  retry: "Try again",
  loading: "Loading",
} as const
