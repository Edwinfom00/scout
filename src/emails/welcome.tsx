import { EmailButton, EmailHeadline, EmailParagraph, EmailSteps } from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type WelcomeEmailProps = {
  firstName: string
  appUrl: string
}

export const welcomeSubject = "Welcome to Scout"

export function WelcomeEmail({ firstName, appUrl }: WelcomeEmailProps) {
  return (
    <EmailLayout
      preview="Your Scout account is ready. Here is how to get your agent working."
      footerNote="You are receiving this email because you created a Scout account."
    >
      <EmailHeadline>Welcome to Scout</EmailHeadline>
      <EmailParagraph>
        Hi {firstName}, your account is ready. Scout is a career agent that keeps working on
        your job search between visits: it finds roles that fit, prepares applications, and
        checks with you before acting on your behalf.
      </EmailParagraph>
      <EmailParagraph>
        Your agent starts once you finish setting it up. It takes a few minutes, and you can
        change every choice later.
      </EmailParagraph>
      <EmailButton href={appUrl}>Finish setting up Scout</EmailButton>
      <EmailSteps
        title="Get started"
        steps={[
          {
            title: "Build your profile",
            description: "Tell Scout the roles, skills, and seniority you are aiming for.",
          },
          {
            title: "Add your CV",
            description: "Scout uses it to match opportunities and draft applications.",
          },
          {
            title: "Set your boundaries",
            description:
              "Choose what Scout may do on its own and what always needs your approval.",
          },
        ]}
      />
    </EmailLayout>
  )
}

WelcomeEmail.PreviewProps = {
  firstName: "Alex",
  appUrl: "https://scout.example.com",
} satisfies WelcomeEmailProps

export default WelcomeEmail
