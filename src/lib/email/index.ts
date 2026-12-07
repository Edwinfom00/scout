export {
  EMAIL_TYPES,
  EmailDeliveryError,
  sendEmail,
  type EmailType,
  type SendEmailInput,
  type SendEmailResult,
} from "@/lib/email/send-email"
export { EMAIL_SENDERS, type EmailSender } from "@/lib/email/senders"
export type {
  EmailTemplate,
  EmailTemplateName,
  EmailTemplateProps,
  RenderedEmail,
} from "@/lib/email/templates"
