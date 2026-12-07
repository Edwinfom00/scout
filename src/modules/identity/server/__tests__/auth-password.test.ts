import { describe, expect, it, vi } from "vitest"
import type { AuthSecurityEvent } from "@/modules/identity/server/auth-events"
import { createOnPasswordReset } from "@/modules/identity/server/auth-password"

describe("createOnPasswordReset", () => {
  it("records the reset with the user ID only", async () => {
    const events: AuthSecurityEvent[] = []
    const onPasswordReset = createOnPasswordReset(
      vi.fn((event: AuthSecurityEvent) => {
        events.push(event)
      }),
    )
    const user = {
      id: "0b6f1c1e-6f43-4b8e-9a51-1d2f0c3b7a10",
      email: "ada@example.com",
      emailVerified: true,
      name: "Ada",
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await onPasswordReset({ user })

    expect(events).toEqual([{ type: "auth.password.reset", userId: user.id }])
    expect(JSON.stringify(events)).not.toContain(user.email)
  })
})
