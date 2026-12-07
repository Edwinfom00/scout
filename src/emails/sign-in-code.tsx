import {
  EmailCode,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type SignInCodeEmailProps = {
  code: string
  email: string
  expiresInMinutes: number
}

export const signInCodeSubject = "Your Scout sign-in code"

export function SignInCodeEmail({ code, email, expiresInMinutes }: SignInCodeEmailProps) {
  return (
    <EmailLayout
      preview={`Use this code within ${expiresInMinutes} minutes to sign in to Scout.`}
      footerNote="This is an automated security email from Scout. Scout never asks for your sign-in code by phone, chat, or email."
    >
      <EmailHeadline>Your sign-in code</EmailHeadline>
      <EmailParagraph>
        Enter this code on the Scout sign-in page to finish signing in. It works once and
        expires in {expiresInMinutes} minutes.
      </EmailParagraph>
      <EmailCode label="Sign-in code" code={code} />
      <EmailDetails
        details={[
          { label: "Expires in", value: `${expiresInMinutes} minutes` },
          { label: "Sent to", value: email },
        ]}
      />
      <EmailNotice title="Didn't try to sign in?">
        You can ignore this email. The code expires on its own, and no one can use it without
        access to your inbox.
      </EmailNotice>
    </EmailLayout>
  )
}

SignInCodeEmail.PreviewProps = {
  code: "482193",
  email: "alex@example.com",
  expiresInMinutes: 5,
} satisfies SignInCodeEmailProps

export default SignInCodeEmail
