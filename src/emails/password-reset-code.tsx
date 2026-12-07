import {
  EmailCode,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type PasswordResetCodeEmailProps = {
  code: string
  email: string
  expiresInMinutes: number
}

export const passwordResetCodeSubject = "Reset your Scout password"

export function PasswordResetCodeEmail({
  code,
  email,
  expiresInMinutes,
}: PasswordResetCodeEmailProps) {
  return (
    <EmailLayout
      preview={`Use this code within ${expiresInMinutes} minutes to set a new Scout password.`}
      footerNote="This is an automated security email from Scout. Scout never asks for your reset code by phone, chat, or email."
    >
      <EmailHeadline>Reset your password</EmailHeadline>
      <EmailParagraph>
        Enter this code in Scout to set a new password. It works once and expires in{" "}
        {expiresInMinutes} minutes.
      </EmailParagraph>
      <EmailParagraph>
        When your new password is set, Scout signs you out on every device, so you will need to
        sign in again.
      </EmailParagraph>
      <EmailCode label="Reset code" code={code} />
      <EmailDetails
        details={[
          { label: "Expires in", value: `${expiresInMinutes} minutes` },
          { label: "Sent to", value: email },
        ]}
      />
      <EmailNotice title="Didn't ask to reset your password?">
        You can ignore this email. Your password stays the same unless someone enters this code.
      </EmailNotice>
    </EmailLayout>
  )
}

PasswordResetCodeEmail.PreviewProps = {
  code: "905716",
  email: "alex@example.com",
  expiresInMinutes: 5,
} satisfies PasswordResetCodeEmailProps

export default PasswordResetCodeEmail
