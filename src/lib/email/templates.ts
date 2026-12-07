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
import type { EmailSender } from "@/lib/email/senders"

export const EMAIL_TEMPLATE = {
  Welcome: "welcome",
  SignInCode: "sign-in-code",
  PasswordResetCode: "password-reset-code",
  PasswordChanged: "password-changed",
  NewSignIn: "new-sign-in",
  AgentUpdate: "agent-update",
  WeeklyDigest: "weekly-digest",
  SupportReply: "support-reply",
  PaymentReceipt: "payment-receipt",
} as const

export const EMAIL_TYPES = ["transactional", "notification"] as const

export type EmailType = (typeof EMAIL_TYPES)[number]

export type RenderedEmail = {
  subject: string
  html: string
  text: string
}

export type EmailTemplateProps = {
  [EMAIL_TEMPLATE.Welcome]: WelcomeEmailProps
  [EMAIL_TEMPLATE.SignInCode]: SignInCodeEmailProps
  [EMAIL_TEMPLATE.PasswordResetCode]: PasswordResetCodeEmailProps
  [EMAIL_TEMPLATE.PasswordChanged]: PasswordChangedEmailProps
  [EMAIL_TEMPLATE.NewSignIn]: NewSignInEmailProps
  [EMAIL_TEMPLATE.AgentUpdate]: AgentUpdateEmailProps
  [EMAIL_TEMPLATE.WeeklyDigest]: WeeklyDigestEmailProps
  [EMAIL_TEMPLATE.SupportReply]: SupportReplyEmailProps
  [EMAIL_TEMPLATE.PaymentReceipt]: PaymentReceiptEmailProps
}

export type EmailTemplateName = keyof EmailTemplateProps

export type EmailTemplate<Name extends EmailTemplateName = EmailTemplateName> = {
  [Key in Name]: { name: Key; props: EmailTemplateProps[Key] }
}[Name]

type EmailTemplateDefinition<Props> = {
  sender: EmailSender
  type: EmailType
  subject: string | ((props: Props) => string)
  component: (props: Props) => ReactElement
}

type EmailTemplateDefinitions = {
  [Name in EmailTemplateName]: EmailTemplateDefinition<EmailTemplateProps[Name]>
}

export const EMAIL_TEMPLATE_DEFINITIONS: EmailTemplateDefinitions = {
  [EMAIL_TEMPLATE.Welcome]: {
    sender: "welcome",
    type: "transactional",
    subject: welcomeSubject,
    component: WelcomeEmail,
  },
  [EMAIL_TEMPLATE.SignInCode]: {
    sender: "verify",
    type: "transactional",
    subject: signInCodeSubject,
    component: SignInCodeEmail,
  },
  [EMAIL_TEMPLATE.PasswordResetCode]: {
    sender: "security",
    type: "transactional",
    subject: passwordResetCodeSubject,
    component: PasswordResetCodeEmail,
  },
  [EMAIL_TEMPLATE.PasswordChanged]: {
    sender: "security",
    type: "transactional",
    subject: passwordChangedSubject,
    component: PasswordChangedEmail,
  },
  [EMAIL_TEMPLATE.NewSignIn]: {
    sender: "security",
    type: "transactional",
    subject: newSignInSubject,
    component: NewSignInEmail,
  },
  [EMAIL_TEMPLATE.AgentUpdate]: {
    sender: "notifications",
    type: "notification",
    subject: agentUpdateSubject,
    component: AgentUpdateEmail,
  },
  [EMAIL_TEMPLATE.WeeklyDigest]: {
    sender: "digest",
    type: "notification",
    subject: weeklyDigestSubject,
    component: WeeklyDigestEmail,
  },
  [EMAIL_TEMPLATE.SupportReply]: {
    sender: "support",
    type: "transactional",
    subject: supportReplySubject,
    component: SupportReplyEmail,
  },
  [EMAIL_TEMPLATE.PaymentReceipt]: {
    sender: "billing",
    type: "transactional",
    subject: paymentReceiptSubject,
    component: PaymentReceiptEmail,
  },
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
