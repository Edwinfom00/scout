import { useTranslations } from "next-intl"
import type { AuthErrorMessage, AuthValidationMessage } from "@/modules/identity/@types"
import { AUTH_MESSAGE_VALUES, AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"

function isValidationMessage(message: string): message is AuthValidationMessage {
  return Object.hasOwn(AUTH_VALIDATION_MESSAGES, message)
}

export function useAuthErrorText() {
  const t = useTranslations("auth.errors")
  return (message: AuthErrorMessage | null) => (message ? t(message, AUTH_MESSAGE_VALUES) : null)
}

export function useAuthValidationText() {
  const t = useTranslations("auth.validation")
  return (message?: string) => {
    if (!message) return undefined
    return isValidationMessage(message) ? t(message, AUTH_MESSAGE_VALUES) : message
  }
}
