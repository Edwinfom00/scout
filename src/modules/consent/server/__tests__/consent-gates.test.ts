import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ConsentGateDecision } from "@/modules/consent/@types"

const requireSession = vi.fn()
const evaluate = vi.fn()

vi.mock("@/modules/identity/server/queries", () => ({ requireSession }))
vi.mock("@/modules/consent/server/consent", () => ({
  getConsentService: () => ({ evaluate }),
}))

const { ConsentRequiredError, requireConsent, requireConsentForUser } = await import(
  "@/modules/consent/server/consent-gates"
)

const USER_ID = "00000000-0000-4000-8000-000000000001"

const satisfied: ConsentGateDecision = {
  operation: "platform_access",
  outcome: "satisfied",
  evidence: [
    {
      documentKind: "ai_delegation_agreement",
      documentVersion: "1.0.0",
      contentHash: "a".repeat(64),
      acceptanceId: "acceptance-1",
    },
  ],
}

const denied: ConsentGateDecision = {
  operation: "external_connection",
  outcome: "denied",
  denials: [{ documentKind: "ai_delegation_agreement", reason: "withdrawn" }],
}

beforeEach(() => {
  requireSession.mockResolvedValue({ user: { id: USER_ID }, session: { id: "session-1" } })
})

describe("requireConsent", () => {
  it("evaluates the user resolved from the server session", async () => {
    evaluate.mockResolvedValue(satisfied)
    await expect(requireConsent("platform_access")).resolves.toEqual(satisfied.evidence)
    expect(evaluate).toHaveBeenCalledWith(USER_ID, "platform_access")
  })

  it("throws a typed error carrying the denial reasons", async () => {
    evaluate.mockResolvedValue(denied)
    const error = await requireConsent("external_connection").catch((caught) => caught)
    expect(error).toBeInstanceOf(ConsentRequiredError)
    expect(error).toMatchObject({ operation: "external_connection", denials: denied.denials })
  })

  it("propagates the authentication failure without evaluating consent", async () => {
    requireSession.mockRejectedValue(new Error("Authentication required"))
    await expect(requireConsent("agent_activation")).rejects.toThrow("Authentication required")
    expect(evaluate).not.toHaveBeenCalled()
  })
})

describe("requireConsentForUser", () => {
  it("gates background work for a trusted user id", async () => {
    evaluate.mockResolvedValue({ ...denied, operation: "agent_activation" })
    await expect(requireConsentForUser(USER_ID, "agent_activation")).rejects.toBeInstanceOf(
      ConsentRequiredError,
    )
  })
})
