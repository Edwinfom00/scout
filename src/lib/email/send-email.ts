import "server-only"
import { Resend } from "resend"
import { getEmailEnv } from "@/lib/server-env"
import {
  EMAIL_TEMPLATE_DEFINITIONS,
  renderEmailTemplate,
  type EmailTemplate,
  type EmailTemplateName,
  type EmailTemplateProps,
  type EmailType,
} from "@/lib/email/templates"
import { formatSenderAddress } from "@/lib/email/senders"

export type SendEmailInput<Name extends EmailTemplateName> = {
  props: EmailTemplateProps[Name]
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

export async function sendEmail<Name extends EmailTemplateName>(
  name: Name,
  { props, to, replyTo, idempotencyKey }: SendEmailInput<Name>,
): Promise<SendEmailResult> {
  const env = getEmailEnv()
  const { sender, type } = EMAIL_TEMPLATE_DEFINITIONS[name]
  const { subject, html, text } = await renderEmailTemplate({ name, props } as EmailTemplate<Name>)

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
        { name: "template", value: name.replace(/[^\w-]/g, "_") },
      ],
    },
    idempotencyKey ? { idempotencyKey } : undefined,
  )

  if (error || !data) {
    throw new EmailDeliveryError(type, name, {
      name: error?.name ?? "unknown_error",
      message: error?.message ?? "Resend returned no email id",
    })
  }

  return { id: data.id }
}
