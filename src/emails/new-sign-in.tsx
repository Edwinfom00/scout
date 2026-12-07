import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type NewSignInEmailProps = {
  device: string
  location: string
  signedInAt: string
  method: string
  securityUrl: string
}

export const newSignInSubject = "New sign-in to your Scout account"

export function NewSignInEmail({
  device,
  location,
  signedInAt,
  method,
  securityUrl,
}: NewSignInEmailProps) {
  return (
    <EmailLayout
      preview={`Scout noticed a sign-in from ${device} in ${location}.`}
      footerNote="This is an automated security email from Scout. We send it when your account is used from a device we have not seen before."
    >
      <EmailHeadline>New sign-in</EmailHeadline>
      <EmailParagraph>
        Your Scout account was just used on a device we have not seen before. If this was you,
        there is nothing to do.
      </EmailParagraph>
      <EmailDetails
        details={[
          { label: "Device", value: device },
          { label: "Location", value: location },
          { label: "Method", value: method },
          { label: "Time", value: signedInAt },
        ]}
      />
      <EmailButton href={securityUrl}>Review active sessions</EmailButton>
      <EmailNotice title="Don't recognize this?">
        Sign out every session and change your password from your security settings. Scout
        will pause anything waiting on your approval until you are back in.
      </EmailNotice>
    </EmailLayout>
  )
}

NewSignInEmail.PreviewProps = {
  device: "Chrome on macOS",
  location: "Berlin, Germany",
  signedInAt: "December 7, 2026 at 09:14 CET",
  method: "Google",
  securityUrl: "https://scout.example.com/settings/security",
} satisfies NewSignInEmailProps

export default NewSignInEmail
