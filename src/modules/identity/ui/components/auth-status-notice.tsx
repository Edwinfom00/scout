import { FormMessage } from "@/components/shared/form-message"
import { AUTH_ERROR_MESSAGES, AUTH_SHARED_COPY } from "@/modules/identity/constants/copy"
import { AUTH_STATUS } from "@/modules/identity/constants/routes"

type AuthStatusNoticeProps = {
  status?: string
  error?: string
}

export function AuthStatusNotice({ status, error }: AuthStatusNoticeProps) {
  if (error) return <FormMessage message={AUTH_ERROR_MESSAGES.socialCallbackFailed} />
  if (status === AUTH_STATUS.passwordReset) {
    return <FormMessage message={AUTH_SHARED_COPY.passwordReset} variant="success" />
  }
  return null
}
