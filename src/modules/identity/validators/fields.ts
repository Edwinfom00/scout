import { z } from "zod"
import { AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/modules/identity/constants/limits"

export const nameField = z
  .string()
  .trim()
  .min(1, AUTH_VALIDATION_MESSAGES.nameRequired)
  .max(NAME_MAX_LENGTH, AUTH_VALIDATION_MESSAGES.nameTooLong)

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH, AUTH_VALIDATION_MESSAGES.emailInvalid)
  .pipe(z.email(AUTH_VALIDATION_MESSAGES.emailInvalid))

export const currentPasswordField = z
  .string()
  .min(1, AUTH_VALIDATION_MESSAGES.passwordRequired)
  .max(PASSWORD_MAX_LENGTH, AUTH_VALIDATION_MESSAGES.passwordTooLong)

export const newPasswordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, AUTH_VALIDATION_MESSAGES.passwordTooShort)
  .max(PASSWORD_MAX_LENGTH, AUTH_VALIDATION_MESSAGES.passwordTooLong)

export const otpField = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), AUTH_VALIDATION_MESSAGES.otpInvalid)
