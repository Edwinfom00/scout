export {
  EmailDeliveryError,
  sendEmail,
  type SendEmailInput,
  type SendEmailResult,
} from "@/lib/email/send-email"
export { EMAIL_SENDERS, type EmailSender } from "@/lib/email/senders"
export {
  EMAIL_TEMPLATE,
  EMAIL_TYPES,
  type EmailTemplate,
  type EmailTemplateName,
  type EmailTemplateProps,
  type EmailType,
  type RenderedEmail,
} from "@/lib/email/templates"
