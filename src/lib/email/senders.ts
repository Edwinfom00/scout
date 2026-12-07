const EMAIL_BRAND_NAME = "Scout";

export const EMAIL_SENDERS = {
  welcome: { localPart: "welcome", displayName: EMAIL_BRAND_NAME },
  verify: { localPart: "verify", displayName: EMAIL_BRAND_NAME },
  security: {
    localPart: "security",
    displayName: `${EMAIL_BRAND_NAME} Security`,
  },
  notifications: { localPart: "notifications", displayName: EMAIL_BRAND_NAME },
  digest: { localPart: "digest", displayName: `${EMAIL_BRAND_NAME} Digest` },
  support: { localPart: "support", displayName: `${EMAIL_BRAND_NAME} Support` },
  billing: { localPart: "billing", displayName: `${EMAIL_BRAND_NAME} Billing` },
  noReply: { localPart: "no-reply", displayName: EMAIL_BRAND_NAME },
} as const satisfies Record<string, { localPart: string; displayName: string }>;

export type EmailSender = keyof typeof EMAIL_SENDERS;

export function formatSenderAddress(
  sender: EmailSender,
  domain: string,
): string {
  const { localPart, displayName } = EMAIL_SENDERS[sender];
  return `${displayName} <${localPart}@${domain.toLowerCase()}>`;
}
