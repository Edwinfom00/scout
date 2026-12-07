import { describe, expect, it } from "vitest"
import { AUTH_ERROR_MESSAGES } from "@/modules/identity/constants/messages"
import { runAuthRequest, toAuthErrorMessage } from "@/modules/identity/client/auth-errors"

describe("toAuthErrorMessage", () => {
  it("maps known Better Auth codes to user copy", () => {
    expect(toAuthErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 })).toBe(
      AUTH_ERROR_MESSAGES.invalidCredentials,
    )
    expect(toAuthErrorMessage({ code: "INVALID_OTP", status: 400 })).toBe(AUTH_ERROR_MESSAGES.invalidOtp)
    expect(toAuthErrorMessage({ code: "OTP_EXPIRED", status: 400 })).toBe(AUTH_ERROR_MESSAGES.expiredOtp)
    expect(toAuthErrorMessage({ code: "TOO_MANY_ATTEMPTS", status: 403 })).toBe(
      AUTH_ERROR_MESSAGES.tooManyAttempts,
    )
  })

  it("reports rate limiting whatever the code", () => {
    expect(toAuthErrorMessage({ status: 429 })).toBe(AUTH_ERROR_MESSAGES.rateLimited)
  })

  it("falls back for unknown errors without exposing server text", () => {
    expect(toAuthErrorMessage({ code: "SOMETHING_NEW", status: 500 })).toBe(AUTH_ERROR_MESSAGES.generic)
    expect(toAuthErrorMessage({ status: 500 }, AUTH_ERROR_MESSAGES.socialSignInFailed)).toBe(
      AUTH_ERROR_MESSAGES.socialSignInFailed,
    )
  })
})

describe("runAuthRequest", () => {
  it("returns ok when the server accepts the request", async () => {
    await expect(runAuthRequest(async () => ({ error: null }))).resolves.toEqual({ ok: true })
  })

  it("returns the mapped message when the server refuses", async () => {
    await expect(runAuthRequest(async () => ({ error: { code: "INVALID_OTP", status: 400 } }))).resolves.toEqual({
      ok: false,
      message: AUTH_ERROR_MESSAGES.invalidOtp,
    })
  })

  it("returns the network message when the request throws", async () => {
    await expect(
      runAuthRequest(async () => {
        throw new TypeError("Failed to fetch")
      }),
    ).resolves.toEqual({ ok: false, message: AUTH_ERROR_MESSAGES.network })
  })
})
