import { z } from "zod"
import { currentPasswordField, emailField } from "./fields"

export const passwordSignInSchema = z.object({
  email: emailField,
  password: currentPasswordField,
})

export type PasswordSignInValues = z.infer<typeof passwordSignInSchema>
