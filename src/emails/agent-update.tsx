import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailParagraph,
  type EmailDetail,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type AgentUpdateEmailProps = {
  agentName: string
  title: string
  summary: string
  details: EmailDetail[]
  actionLabel: string
  actionUrl: string
  preferencesUrl: string
}

export function agentUpdateSubject({ agentName, title }: AgentUpdateEmailProps): string {
  return `${agentName}: ${title}`
}

export function AgentUpdateEmail({
  agentName,
  title,
  summary,
  details,
  actionLabel,
  actionUrl,
  preferencesUrl,
}: AgentUpdateEmailProps) {
  return (
    <EmailLayout
      preview={summary}
      footerNote={`You are receiving this because you asked ${agentName} to email you about this kind of update.`}
      footerLink={{ label: "Manage email preferences", href: preferencesUrl }}
    >
      <EmailHeadline>{title}</EmailHeadline>
      <EmailParagraph>{summary}</EmailParagraph>
      {details.length > 0 ? <EmailDetails details={details} /> : null}
      <EmailButton href={actionUrl}>{actionLabel}</EmailButton>
    </EmailLayout>
  )
}

AgentUpdateEmail.PreviewProps = {
  agentName: "Scout",
  title: "An application is ready for review",
  summary:
    "I drafted an application for the Senior Product Designer role at Northwind. It is waiting for your approval before anything is sent.",
  details: [
    { label: "Role", value: "Senior Product Designer" },
    { label: "Company", value: "Northwind" },
    { label: "Match", value: "Strong" },
    { label: "Waiting since", value: "Today at 10:05" },
  ],
  actionLabel: "Review application",
  actionUrl: "https://scout.example.com/approvals/1",
  preferencesUrl: "https://scout.example.com/settings/notifications",
} satisfies AgentUpdateEmailProps

export default AgentUpdateEmail
