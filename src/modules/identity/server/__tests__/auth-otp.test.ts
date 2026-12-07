import { describe, expect, it, vi } from "vitest"
import type { AuthSecurityEvent } from "@/modules/identity/server/auth-events"
import { createSendVerificationOtp } from "@/modules/identity/server/auth-otp"
import {
  AuthOtpMailerUnavailableError,
  developmentConsoleOtpMailer,
  resolveOtpMailer,
  unavailableOtpMailer,
  type AuthOtpMailer,
} from "@/modules/identity/server/auth-otp-mailer"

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
  it("uses the console mailer only in development", () => {
    expect(resolveOtpMailer("development")).toBe(developmentConsoleOtpMailer)
  })

  it.each(["production", "test", undefined])("fails closed when NODE_ENV is %s", (nodeEnv) => {
    expect(resolveOtpMailer(nodeEnv)).toBe(unavailableOtpMailer)
  })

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
