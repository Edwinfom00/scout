import { z } from "zod"
import { AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"
import { emailField, newPasswordField, otpField } from "./fields"

export const forgotPasswordSchema = z.object({
  email: emailField,
})

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    otp: otpField,
    password: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: AUTH_VALIDATION_MESSAGES.passwordsDoNotMatch,
    path: ["confirmPassword"],
  })

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
