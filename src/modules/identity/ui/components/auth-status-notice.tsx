import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { AUTH_ERROR_MESSAGES } from "@/modules/identity/constants/messages"
import { AUTH_STATUS } from "@/modules/identity/constants/routes"

type AuthStatusNoticeProps = {
  status?: string
  error?: string
}

export function AuthStatusNotice({ status, error }: AuthStatusNoticeProps) {
  const t = useTranslations("auth")

  if (error) return <FormMessage message={t(`errors.${AUTH_ERROR_MESSAGES.socialCallbackFailed}`)} />
  if (status === AUTH_STATUS.passwordReset) {
    return <FormMessage message={t("shared.passwordReset")} variant="success" />
  }
  return null
}
