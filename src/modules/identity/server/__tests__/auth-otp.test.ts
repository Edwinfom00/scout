import { beforeEach, describe, expect, it, vi } from "vitest"
import type { AuthSecurityEvent } from "@/modules/identity/server/auth-events"
import { createSendVerificationOtp } from "@/modules/identity/server/auth-otp"
import {
  AuthOtpMailerUnavailableError,
  developmentConsoleOtpMailer,
  resendOtpMailer,
  resolveOtpMailer,
  unavailableOtpMailer,
  type AuthOtpMailer,
} from "@/modules/identity/server/auth-otp-mailer"

const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }))

vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendEmail,
}))

const email = "ada@example.com"
const otp = "482913"

function setup(mailer = vi.fn<AuthOtpMailer>(async () => {})) {
  const events: AuthSecurityEvent[] = []
  const emit = vi.fn((event: AuthSecurityEvent) => {
    events.push(event)
  })
  return { send: createSendVerificationOtp(mailer, emit), mailer, events }
}

describe("createSendVerificationOtp", () => {
  it.each(["sign-in", "forget-password"] as const)(
    "delivers a %s code and records the purpose without email or code",
    async (type) => {
      const { send, mailer, events } = setup()

      await send({ email, otp, type })

      expect(mailer).toHaveBeenCalledWith({ email, otp, purpose: type })
      expect(events).toEqual([{ type: "auth.otp.sent", purpose: type }])
      expect(JSON.stringify(events)).not.toContain(email)
      expect(JSON.stringify(events)).not.toContain(otp)
    },
  )

  it.each(["email-verification", "change-email"] as const)(
    "refuses to deliver a %s code",
    async (type) => {
      const { send, mailer, events } = setup()

      await send({ email, otp, type })

      expect(mailer).not.toHaveBeenCalled()
      expect(events).toEqual([{ type: "auth.otp.refused", reason: "unsupported_purpose" }])
    },
  )

  it("records a delivery failure and rethrows it", async () => {
    const failure = new Error("provider down")
    const { send, events } = setup(vi.fn(async () => {
      throw failure
    }))

    await expect(send({ email, otp, type: "sign-in" })).rejects.toBe(failure)
    expect(events).toEqual([{ type: "auth.otp.delivery_failed", purpose: "sign-in" }])
  })
})

describe("resolveOtpMailer", () => {
  it.each(["development", "production", "test", undefined])(
    "sends through Resend when email is configured and NODE_ENV is %s",
    (nodeEnv) => {
      expect(resolveOtpMailer({ nodeEnv, emailConfigured: true })).toBe(resendOtpMailer)
    },
  )

  it("uses the console mailer in development when email is not configured", () => {
    expect(resolveOtpMailer({ nodeEnv: "development", emailConfigured: false })).toBe(
      developmentConsoleOtpMailer,
    )
  })

  it.each(["production", "test", undefined])(
    "fails closed when email is not configured and NODE_ENV is %s",
    (nodeEnv) => {
      expect(resolveOtpMailer({ nodeEnv, emailConfigured: false })).toBe(unavailableOtpMailer)
    },
  )

  it("rejects delivery when no sender is configured", async () => {
    await expect(unavailableOtpMailer({ email, otp, purpose: "sign-in" })).rejects.toBeInstanceOf(
      AuthOtpMailerUnavailableError,
    )
  })

  it("prints the code in development", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {})

    await developmentConsoleOtpMailer({ email, otp, purpose: "sign-in" })

    expect(info).toHaveBeenCalledOnce()
    expect(info.mock.calls[0]?.[0]).toContain(otp)
  })
})

describe("resendOtpMailer", () => {
  beforeEach(() => {
    sendEmail.mockReset()
    sendEmail.mockResolvedValue({ id: "email_1" })
  })

  it.each([
    ["sign-in", "sign-in-code"],
    ["forget-password", "password-reset-code"],
  ] as const)("sends a %s code with the %s template", async (purpose, template) => {
    await resendOtpMailer({ email, otp, purpose })

    expect(sendEmail).toHaveBeenCalledWith(template, {
      to: email,
      props: { code: otp, email, expiresInMinutes: 5 },
    })
  })

  it("propagates a provider rejection", async () => {
    const failure = new Error("domain is not verified")
    sendEmail.mockRejectedValue(failure)

    await expect(resendOtpMailer({ email, otp, purpose: "sign-in" })).rejects.toBe(failure)
  })
})
