import { z } from "zod"
import { NAME_MAX_LENGTH } from "@/modules/identity/constants/limits"
import { AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"

type AccountNameParts = { firstName: string; lastName: string }

const namePart = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/gu, " "))

export const accountNameSchema = z
  .object({
    firstName: namePart.pipe(z.string().min(1, AUTH_VALIDATION_MESSAGES.nameRequired)),
    lastName: namePart,
  })
  .refine((values) => joinAccountName(values).length <= NAME_MAX_LENGTH, {
    message: AUTH_VALIDATION_MESSAGES.nameTooLong,
    path: ["lastName"],
  })

export type AccountNameInput = z.input<typeof accountNameSchema>

export type AccountNameValues = z.output<typeof accountNameSchema>

export function joinAccountName({ firstName, lastName }: AccountNameParts): string {
  return [firstName, lastName].filter(Boolean).join(" ")
}

export function splitAccountName(name: string): AccountNameParts {
  const [firstName = "", ...rest] = name.trim().split(/\s+/u)
  return { firstName, lastName: rest.join(" ") }
}
