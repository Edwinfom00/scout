import {
  EmailButton,
  EmailDetails,
  EmailHeadline,
  EmailNotice,
  EmailParagraph,
  type EmailDetail,
} from "./_components/email-blocks"
import { EmailLayout } from "./_components/email-layout"

export type PaymentReceiptEmailProps = {
  firstName: string
  planName: string
  receiptNumber: string
  paidAt: string
  lineItems: EmailDetail[]
  total: string
  nextChargeDate: string
  billingUrl: string
}

export function paymentReceiptSubject({ receiptNumber }: PaymentReceiptEmailProps): string {
  return `Your Scout receipt ${receiptNumber}`
}

export function PaymentReceiptEmail({
  firstName,
  planName,
  receiptNumber,
  paidAt,
  lineItems,
  total,
  nextChargeDate,
  billingUrl,
}: PaymentReceiptEmailProps) {
  return (
    <EmailLayout
      preview={`Payment received for Scout ${planName}. Total ${total}.`}
      footerNote="You are receiving this receipt because you have a paid Scout plan. Keep it for your records."
    >
      <EmailHeadline>Payment received</EmailHeadline>
      <EmailParagraph>
        Hi {firstName}, thanks for your payment for Scout {planName}. Your plan stays active, and
        your next charge is on {nextChargeDate}.
      </EmailParagraph>
      <EmailParagraph>
        Receipt {receiptNumber}, paid {paidAt}.
      </EmailParagraph>
      <EmailDetails details={[...lineItems, { label: "Total", value: total }]} />
      <EmailButton href={billingUrl}>Manage billing</EmailButton>
      <EmailNotice title="Questions about a charge?">
        Reply to this email and the Scout billing team will help.
      </EmailNotice>
    </EmailLayout>
  )
}

PaymentReceiptEmail.PreviewProps = {
  firstName: "Alex",
  planName: "Pro",
  receiptNumber: "SC-2026-0412",
  paidAt: "December 7, 2026",
  lineItems: [
    { label: "Scout Pro, monthly", value: "€29.00" },
    { label: "VAT (19%)", value: "€5.51" },
  ],
  total: "€34.51",
  nextChargeDate: "January 7, 2027",
  billingUrl: "https://scout.example.com/settings/billing",
} satisfies PaymentReceiptEmailProps

export default PaymentReceiptEmail
