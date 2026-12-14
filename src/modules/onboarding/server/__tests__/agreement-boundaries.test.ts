import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ONBOARDING_SERVER = join(process.cwd(), "src", "modules", "onboarding", "server")

function exportedFunction(source: string, name: string) {
  const body = source.slice(source.indexOf(`export async function ${name}`))
  const end = body.indexOf("\nexport ", 1)
  return end === -1 ? body : body.slice(0, end)
}

describe("agreement stage boundaries", () => {
  it("accepts only for a signed-in user whose agreement stage is unlocked", () => {
    const actions = readFileSync(join(ONBOARDING_SERVER, "actions.ts"), "utf8")
    const fn = exportedFunction(actions, "acceptDelegationAgreement")
    const accept = fn.indexOf("acceptLegalDocument(")
    expect(accept).toBeGreaterThan(-1)
    expect(fn.indexOf("getCurrentSession()")).toBeGreaterThan(-1)
    expect(fn.indexOf("getCurrentSession()")).toBeLessThan(accept)
    expect(fn.indexOf('isStageUnlocked(progress, "agreement")')).toBeGreaterThan(-1)
    expect(fn.indexOf('isStageUnlocked(progress, "agreement")')).toBeLessThan(accept)
    expect(fn.indexOf("acceptAgreementSchema.safeParse(input)")).toBeLessThan(accept)
  })

  it("passes the user's own acknowledgements to Consent instead of filling them in", () => {
    const fn = exportedFunction(readFileSync(join(ONBOARDING_SERVER, "actions.ts"), "utf8"), "acceptDelegationAgreement")
    expect(fn).toMatch(/acknowledgedSectionIds: parsed\.data\.acknowledgedSectionIds/)
    expect(fn).not.toMatch(/requiredAcknowledgements/)
  })

  it("serves agreement files only to a signed-in user, for the offered or an accepted version", () => {
    const file = readFileSync(join(ONBOARDING_SERVER, "agreement-file.ts"), "utf8")
    const respond = file.slice(file.indexOf("export async function respondWithAgreementFile"))
    expect(respond.indexOf("getCurrentSession()")).toBeGreaterThan(-1)
    expect(respond.indexOf("getCurrentSession()")).toBeLessThan(respond.indexOf("isVersionOpenToUser(version)"))
    expect(respond.indexOf("isVersionOpenToUser(version)")).toBeLessThan(respond.indexOf("exportLegalDocument("))
  })
})
