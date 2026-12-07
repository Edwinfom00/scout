import type { AUTH_ERROR_MESSAGES, AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"
import type { AUTH_STATUS } from "@/modules/identity/constants/routes"
import type { AUTH_FIELD_SIGNALS } from "@/modules/identity/constants/showcase"

type ValuesOf<T> = T[keyof T]

export type AuthErrorMessage = ValuesOf<typeof AUTH_ERROR_MESSAGES>

export type AuthValidationMessage = ValuesOf<typeof AUTH_VALIDATION_MESSAGES>

export type AuthStatus = ValuesOf<typeof AUTH_STATUS>

export type AuthResult = { ok: true } | { ok: false; message: AuthErrorMessage }

export type FieldSignal = (typeof AUTH_FIELD_SIGNALS)[number]

export type StrongFieldSignal = Extract<FieldSignal, { strength: "strong" }>
