import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailParagraph,
  EmailSteps,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type DigestOpportunity = {
  role: string
  company: string
  location: string
  url: string
}

export type WeeklyDigestEmailProps = {
  firstName: string
  weekLabel: string
  opportunitiesFound: number
  applicationsPrepared: number
  awaitingApproval: number
  timeUsed: string
  opportunities: DigestOpportunity[]
  dashboardUrl: string
  preferencesUrl: string
}

export function weeklyDigestSubject({ weekLabel }: WeeklyDigestEmailProps): string {
  return `Your Scout week: ${weekLabel}`
}

export function WeeklyDigestEmail({
  firstName,
  weekLabel,
  opportunitiesFound,
  applicationsPrepared,
  awaitingApproval,
  timeUsed,
  opportunities,
  dashboardUrl,
  preferencesUrl,
}: WeeklyDigestEmailProps) {
  return (
    <EmailLayout
      preview={`${opportunitiesFound} new opportunities and ${awaitingApproval} waiting for you this week.`}
      footerNote="You are receiving the weekly digest because it is turned on in your Scout settings."
      footerLink={{ label: "Manage email preferences", href: preferencesUrl }}
    >
      <EmailHeadline>Your week with Scout</EmailHeadline>
      <EmailParagraph>
        Hi {firstName}, here is what Scout did for you during {weekLabel}.
      </EmailParagraph>
      <EmailDetails
        details={[
          { label: "New opportunities", value: String(opportunitiesFound) },
          { label: "Applications prepared", value: String(applicationsPrepared) },
          { label: "Waiting for your approval", value: String(awaitingApproval) },
          { label: "Agent time used", value: timeUsed },
        ]}
      />
      <EmailButton href={dashboardUrl}>Open Scout</EmailButton>
      {opportunities.length > 0 ? (
        <EmailSteps
          title="Top matches"
          steps={opportunities.map(({ role, company, location, url }) => ({
            title: role,
            description: `${company} · ${location}`,
            linkLabel: "View opportunity",
            href: url,
          }))}
        />
      ) : null}
    </EmailLayout>
  )
}

WeeklyDigestEmail.PreviewProps = {
  firstName: "Alex",
  weekLabel: "December 1 to 7",
  opportunitiesFound: 14,
  applicationsPrepared: 3,
  awaitingApproval: 2,
  timeUsed: "2 h 40 min of 5 h",
  opportunities: [
    {
      role: "Senior Product Designer",
      company: "Northwind",
      location: "Berlin, hybrid",
      url: "https://scout.example.com/opportunities/1",
    },
    {
      role: "Design Systems Lead",
      company: "Fabrikam",
      location: "Remote, EU",
      url: "https://scout.example.com/opportunities/2",
    },
    {
      role: "Staff UX Designer",
      company: "Contoso",
      location: "Munich",
      url: "https://scout.example.com/opportunities/3",
    },
  ],
  dashboardUrl: "https://scout.example.com",
  preferencesUrl: "https://scout.example.com/settings/notifications",
} satisfies WeeklyDigestEmailProps

export default WeeklyDigestEmail
