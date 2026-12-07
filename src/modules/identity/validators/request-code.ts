import { z } from "zod"
import { emailField, nameField } from "./fields"

export const requestSignInCodeSchema = z.object({
  email: emailField,
})

export type RequestSignInCodeValues = z.infer<typeof requestSignInCodeSchema>

export const requestSignUpCodeSchema = z.object({
  name: nameField,
  email: emailField,
})

export type RequestSignUpCodeValues = z.infer<typeof requestSignUpCodeSchema>
