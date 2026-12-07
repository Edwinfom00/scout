import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type PasswordChangedEmailProps = {
  email: string
  changedAt: string
  signInUrl: string
}

export const passwordChangedSubject = "Your Scout password was changed"

export function PasswordChangedEmail({ email, changedAt, signInUrl }: PasswordChangedEmailProps) {
  return (
    <EmailLayout
      preview="Your Scout password was changed and every device was signed out."
      footerNote="This is an automated security email from Scout. We send it every time your password changes."
    >
      <EmailHeadline>Password changed</EmailHeadline>
      <EmailParagraph>
        The password for your Scout account was just changed. For your safety, Scout signed you
        out on every device.
      </EmailParagraph>
      <EmailDetails
        details={[
          { label: "Account", value: email },
          { label: "Changed", value: changedAt },
        ]}
      />
      <EmailButton href={signInUrl}>Sign in to Scout</EmailButton>
      <EmailNotice title="Didn't change your password?">
        Reset it now from the Scout sign-in page with &quot;Forgot password&quot;. A reset code
        goes only to this inbox, so it also signs out anyone who used the old password.
      </EmailNotice>
    </EmailLayout>
  )
}

PasswordChangedEmail.PreviewProps = {
  email: "alex@example.com",
  changedAt: "December 7, 2026 at 14:32 CET",
  signInUrl: "https://scout.example.com/sign-in",
} satisfies PasswordChangedEmailProps

export default PasswordChangedEmail
