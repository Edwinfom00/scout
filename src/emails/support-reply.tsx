import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
  EmailQuote,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type SupportReplyEmailProps = {
  firstName: string
  agentName: string
  ticketReference: string
  ticketSubject: string
  message: string
  ticketUrl: string
}

export function supportReplySubject({
  ticketReference,
  ticketSubject,
}: SupportReplyEmailProps): string {
  return `Re: ${ticketSubject} [${ticketReference}]`
}

export function SupportReplyEmail({
  firstName,
  agentName,
  ticketReference,
  ticketSubject,
  message,
  ticketUrl,
}: SupportReplyEmailProps) {
  return (
    <EmailLayout
      preview={`${agentName} from Scout Support replied to your request.`}
      footerNote="You are receiving this because you contacted Scout Support. Reply to this email to continue the conversation."
    >
      <EmailHeadline>We replied to your request</EmailHeadline>
      <EmailParagraph>
        Hi {firstName}, {agentName} from the Scout Support team answered your request.
      </EmailParagraph>
      <EmailQuote>{message}</EmailQuote>
      <EmailDetails
        details={[
          { label: "Request", value: ticketSubject },
          { label: "Reference", value: ticketReference },
        ]}
      />
      <EmailButton href={ticketUrl}>View the conversation</EmailButton>
      <EmailNotice title="Need anything else?">
        Reply to this email and your message goes straight to the same request.
      </EmailNotice>
    </EmailLayout>
  )
}

SupportReplyEmail.PreviewProps = {
  firstName: "Alex",
  agentName: "Mira",
  ticketReference: "SUP-1042",
  ticketSubject: "Connecting my calendar",
  message:
    "Thanks for the details. The calendar connection had expired, so Scout could not see your availability.\n\nOpen Settings, then Connections, and reconnect your calendar. Your interview scheduling will resume right away.",
  ticketUrl: "https://scout.example.com/support/SUP-1042",
} satisfies SupportReplyEmailProps

export default SupportReplyEmail
