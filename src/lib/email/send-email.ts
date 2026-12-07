import "server-only"
import { Resend } from "resend"
import { getEmailEnv } from "@/lib/server-env"
import {
  renderEmailTemplate,
  type EmailTemplate,
  type EmailTemplateName,
} from "@/lib/email/templates"
import { formatSenderAddress, type EmailSender } from "@/lib/email/senders"

export const EMAIL_TYPES = ["transactional", "notification"] as const

export type EmailType = (typeof EMAIL_TYPES)[number]

export type SendEmailInput<Name extends EmailTemplateName> = {
  type: EmailType
  sender: EmailSender
  template: EmailTemplate<Name>
  to: string | string[]
  replyTo?: string | string[]
  idempotencyKey?: string
}

export type SendEmailResult = { id: string }

export class EmailDeliveryError extends Error {
  constructor(
    readonly type: EmailType,
    readonly templateName: EmailTemplateName,
    readonly providerError: { name: string; message: string },
  ) {
    super(`Email "${templateName}" (${type}) was rejected: ${providerError.message}`)
    this.name = "EmailDeliveryError"
  }
}

let resendClient: Resend | undefined

function getResendClient(apiKey: string): Resend {
  resendClient ??= new Resend(apiKey)
  return resendClient
}

export async function sendEmail<Name extends EmailTemplateName>({
  type,
  sender,
  template,
  to,
  replyTo,
  idempotencyKey,
}: SendEmailInput<Name>): Promise<SendEmailResult> {
  const env = getEmailEnv()
  const { subject, html, text } = await renderEmailTemplate(template)

  const { data, error } = await getResendClient(env.RESEND_API_KEY).emails.send(
    {
      from: formatSenderAddress(sender, env.EMAIL_DOMAIN),
      to,
      replyTo,
      subject,
      html,
      text,
      tags: [
        { name: "type", value: type },
        { name: "sender", value: sender },
        { name: "template", value: String(template.name).replace(/[^\w-]/g, "_") },
      ],
    },
    idempotencyKey ? { idempotencyKey } : undefined,
  )

  if (error || !data) {
    throw new EmailDeliveryError(type, template.name, {
      name: error?.name ?? "unknown_error",
      message: error?.message ?? "Resend returned no email id",
    })
  }

  return { id: data.id }
}
