import "server-only";
import type { AuthOtpPurpose } from "@/modules/identity/constants/auth";

export type AuthSecurityEvent =
  | { type: "auth.user.created"; userId: string }
  | { type: "auth.user.rejected"; reason: "unverified_email" }
  | { type: "auth.session.created"; userId: string; sessionId: string }
  | { type: "auth.session.revoked"; userId: string; sessionId: string }
  | { type: "auth.account.linked"; userId: string; providerId: string }
  | { type: "auth.account.unlinked"; userId: string; providerId: string }
  | { type: "auth.otp.sent"; purpose: AuthOtpPurpose }
  | { type: "auth.otp.delivery_failed"; purpose: AuthOtpPurpose }
  | { type: "auth.otp.refused"; reason: "unsupported_purpose" }
  | { type: "auth.password.reset"; userId: string };

export type AuthSecurityEventSink = (
  event: AuthSecurityEvent,
) => void | Promise<void>;

export const logAuthSecurityEvent: AuthSecurityEventSink = (event) => {
  console.info(JSON.stringify({ ...event, at: new Date().toISOString() }));
};
