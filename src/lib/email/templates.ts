import { createElement, type ReactElement } from "react"
import { render } from "react-email"
import {
  AgentUpdateEmail,
  agentUpdateSubject,
  type AgentUpdateEmailProps,
} from "@/emails/agent-update"
import {
  NewSignInEmail,
  newSignInSubject,
  type NewSignInEmailProps,
} from "@/emails/new-sign-in"
import {
  PasswordChangedEmail,
  passwordChangedSubject,
  type PasswordChangedEmailProps,
} from "@/emails/password-changed"
import {
  PasswordResetCodeEmail,
  passwordResetCodeSubject,
  type PasswordResetCodeEmailProps,
} from "@/emails/password-reset-code"
import {
  PaymentReceiptEmail,
  paymentReceiptSubject,
  type PaymentReceiptEmailProps,
} from "@/emails/payment-receipt"
import {
  SignInCodeEmail,
  signInCodeSubject,
  type SignInCodeEmailProps,
} from "@/emails/sign-in-code"
import {
  SupportReplyEmail,
  supportReplySubject,
  type SupportReplyEmailProps,
} from "@/emails/support-reply"
import {
  WeeklyDigestEmail,
  weeklyDigestSubject,
  type WeeklyDigestEmailProps,
} from "@/emails/weekly-digest"
import { WelcomeEmail, welcomeSubject, type WelcomeEmailProps } from "@/emails/welcome"

export type RenderedEmail = {
  subject: string
  html: string
  text: string
}

export type EmailTemplateProps = {
  welcome: WelcomeEmailProps
  "sign-in-code": SignInCodeEmailProps
  "password-reset-code": PasswordResetCodeEmailProps
  "password-changed": PasswordChangedEmailProps
  "new-sign-in": NewSignInEmailProps
  "agent-update": AgentUpdateEmailProps
  "weekly-digest": WeeklyDigestEmailProps
  "support-reply": SupportReplyEmailProps
  "payment-receipt": PaymentReceiptEmailProps
}

export type EmailTemplateName = keyof EmailTemplateProps

export type EmailTemplate<Name extends EmailTemplateName = EmailTemplateName> = {
  [Key in Name]: { name: Key; props: EmailTemplateProps[Key] }
}[Name]

type EmailTemplateDefinition<Props> = {
  subject: string | ((props: Props) => string)
  component: (props: Props) => ReactElement
}

type EmailTemplateDefinitions = {
  [Name in EmailTemplateName]: EmailTemplateDefinition<EmailTemplateProps[Name]>
}

export const EMAIL_TEMPLATE_DEFINITIONS: EmailTemplateDefinitions = {
  welcome: { subject: welcomeSubject, component: WelcomeEmail },
  "sign-in-code": { subject: signInCodeSubject, component: SignInCodeEmail },
  "password-reset-code": { subject: passwordResetCodeSubject, component: PasswordResetCodeEmail },
  "password-changed": { subject: passwordChangedSubject, component: PasswordChangedEmail },
  "new-sign-in": { subject: newSignInSubject, component: NewSignInEmail },
  "agent-update": { subject: agentUpdateSubject, component: AgentUpdateEmail },
  "weekly-digest": { subject: weeklyDigestSubject, component: WeeklyDigestEmail },
  "support-reply": { subject: supportReplySubject, component: SupportReplyEmail },
  "payment-receipt": { subject: paymentReceiptSubject, component: PaymentReceiptEmail },
}

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character])
}

export async function renderEmailTemplate<Name extends EmailTemplateName>(
  template: EmailTemplate<Name>,
): Promise<RenderedEmail> {
  const { subject, component } = EMAIL_TEMPLATE_DEFINITIONS[
    template.name
  ] as EmailTemplateDefinition<EmailTemplateProps[Name]>
  const element = createElement(component, template.props)
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })])
  return {
    subject: typeof subject === "function" ? subject(template.props) : subject,
    html,
    text,
  }
}
