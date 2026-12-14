import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ONBOARDING_SERVER = join(process.cwd(), "src", "modules", "onboarding", "server")

function exportedFunction(source: string, name: string) {
  const body = source.slice(source.indexOf(`export async function ${name}`))
  const end = body.indexOf("\nexport ", 1)
  return end === -1 ? body : body.slice(0, end)
}

describe("activation boundaries", () => {
  const action = exportedFunction(readFileSync(join(ONBOARDING_SERVER, "actions.ts"), "utf8"), "activateAgent")

  it("activates only after the session, the unlocked stage, and a ready decision", () => {
    const activate = action.indexOf("activateAgentForSubject(")
    expect(activate).toBeGreaterThan(-1)
    expect(action.indexOf("getCurrentSession()")).toBeLessThan(action.indexOf("getJourneyState("))
    expect(action.indexOf("getJourneyState(")).toBeLessThan(action.indexOf('isStageUnlocked(journey.progress, "activation")'))
    expect(action.indexOf('isStageUnlocked(journey.progress, "activation")')).toBeLessThan(action.indexOf("evaluateReadiness("))
    expect(action.indexOf('decision.status !== "ready"')).toBeLessThan(activate)
  })

  it("takes no client input, so ownership and evidence come from trusted state", () => {
    expect(action).toMatch(/export async function activateAgent\(\)/)
    expect(action).toMatch(/userId: session\.user\.id/)
    expect(action).toMatch(/fingerprint: decision\.fingerprint/)
  })

  it("keeps persona fields out of readiness", () => {
    for (const file of ["readiness.ts", "activation-stage.ts"]) {
      const source = readFileSync(join(ONBOARDING_SERVER, file), "utf8")
      expect(source).not.toMatch(/displayName|personalityPreset|accentColor|avatarKey|conversationLanguage/)
    }
  })
})
