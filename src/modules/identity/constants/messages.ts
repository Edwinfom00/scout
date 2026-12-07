import {
  NAME_MAX_LENGTH,
  OTP_EXPIRES_IN_MINUTES,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./limits"

export const AUTH_VALIDATION_MESSAGES = {
  nameRequired: "nameRequired",
  nameTooLong: "nameTooLong",
  emailInvalid: "emailInvalid",
  passwordRequired: "passwordRequired",
  passwordTooShort: "passwordTooShort",
  passwordTooLong: "passwordTooLong",
  passwordsDoNotMatch: "passwordsDoNotMatch",
  otpInvalid: "otpInvalid",
} as const

export const AUTH_ERROR_MESSAGES = {
  invalidCredentials: "invalidCredentials",
  invalidOtp: "invalidOtp",
  expiredOtp: "expiredOtp",
  tooManyAttempts: "tooManyAttempts",
  passwordTooShort: "passwordTooShort",
  passwordTooLong: "passwordTooLong",
  rateLimited: "rateLimited",
  socialSignInFailed: "socialSignInFailed",
  socialCallbackFailed: "socialCallbackFailed",
  network: "network",
  generic: "generic",
} as const

export const AUTH_MESSAGE_VALUES = {
  nameMax: NAME_MAX_LENGTH,
  passwordMin: PASSWORD_MIN_LENGTH,
  passwordMax: PASSWORD_MAX_LENGTH,
  otpLength: OTP_LENGTH,
  otpExpiresIn: OTP_EXPIRES_IN_MINUTES,
} as const
