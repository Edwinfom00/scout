import { describe, expect, it, vi } from "vitest"
import type { AuthSecurityEvent } from "@/modules/identity/server/auth-events"
import { createAuthDatabaseHooks } from "@/modules/identity/server/auth-hooks"

const now = new Date("2026-12-07T00:00:00.000Z")

const baseUser = {
  id: "0b6f1f4e-3b0e-4c55-9d1e-0f4f4b8a2c11",
  name: "Ada",
  email: "ada@example.com",
  emailVerified: true,
  image: null,
  createdAt: now,
  updatedAt: now,
}

const baseSession = {
  id: "5d1c3a7e-8f3b-4f8e-a1c2-7e6d5b4a3c21",
  userId: baseUser.id,
  token: "session-token",
  expiresAt: now,
  ipAddress: "203.0.113.7",
  userAgent: "test-agent",
  createdAt: now,
  updatedAt: now,
}

const baseAccount = {
  id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
  userId: baseUser.id,
  accountId: "provider-account-id",
  providerId: "github",
  accessToken: "access-token",
  refreshToken: "refresh-token",
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  scope: "read:user,user:email",
  password: null,
  createdAt: now,
  updatedAt: now,
}

function setup() {
  const events: AuthSecurityEvent[] = []
  const emit = vi.fn((event: AuthSecurityEvent) => {
    events.push(event)
  })
  return { hooks: createAuthDatabaseHooks(emit), events }
}

describe("createAuthDatabaseHooks", () => {
  it("refuses to create a user whose provider email is not verified", async () => {
    const { hooks, events } = setup()

    const result = await hooks.user?.create?.before?.({ ...baseUser, emailVerified: false }, null)

    expect(result).toBe(false)
    expect(events).toEqual([{ type: "auth.user.rejected", reason: "unverified_email" }])
  })

  it("allows a user whose provider email is verified", async () => {
    const { hooks, events } = setup()

    const result = await hooks.user?.create?.before?.(baseUser, null)

    expect(result).toBeUndefined()
    expect(events).toEqual([])
  })

  it("records user creation by id only", async () => {
    const { hooks, events } = setup()

    await hooks.user?.create?.after?.(baseUser, null)

    expect(events).toEqual([{ type: "auth.user.created", userId: baseUser.id }])
  })

  it("records session creation and revocation without token, IP, or user agent", async () => {
    const { hooks, events } = setup()

    await hooks.session?.create?.after?.(baseSession, null)
    await hooks.session?.delete?.after?.(baseSession, null)

    expect(events).toEqual([
      { type: "auth.session.created", userId: baseUser.id, sessionId: baseSession.id },
      { type: "auth.session.revoked", userId: baseUser.id, sessionId: baseSession.id },
    ])
  })

  it("records account linking and unlinking without provider tokens", async () => {
    const { hooks, events } = setup()

    await hooks.account?.create?.after?.(baseAccount, null)
    await hooks.account?.delete?.after?.(baseAccount, null)

    expect(events).toEqual([
      { type: "auth.account.linked", userId: baseUser.id, providerId: "github" },
      { type: "auth.account.unlinked", userId: baseUser.id, providerId: "github" },
    ])
    expect(JSON.stringify(events)).not.toMatch(/token/i)
  })
})
