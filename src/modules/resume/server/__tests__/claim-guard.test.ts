import { describe, expect, it } from "vitest"
import { checkClaim, containsTerm, normalizeClaimText } from "@/modules/resume/server/claim-guard"

const SOURCE = {
  text: "Backend Engineer\nAcme Logistics\nMigrated the order pipeline to Kafka and cut processing time by 40%.",
  vocabulary: ["Kafka", "Kubernetes", "TypeScript", "Acme Logistics", "Softonic"],
}

describe("checkClaim", () => {
  it("accepts a faithful rewording", () => {
    expect(checkClaim("Moved the order pipeline onto Kafka, which cut processing time by 40%.", SOURCE)).toEqual({
      ok: true,
    })
  })

  it("rejects numbers that the fact does not state", () => {
    expect(checkClaim("Cut processing time by 60%.", SOURCE)).toEqual({ ok: false, reason: "unsupported_number" })
    expect(checkClaim("Migrated 12 pipelines to Kafka.", SOURCE)).toEqual({ ok: false, reason: "unsupported_number" })
  })

  it("rejects tools and organizations from elsewhere in the profile", () => {
    expect(checkClaim("Migrated the order pipeline to Kafka on Kubernetes.", SOURCE)).toEqual({
      ok: false,
      reason: "unsupported_term",
    })
    expect(checkClaim("Migrated the Softonic pipeline to Kafka.", SOURCE)).toEqual({
      ok: false,
      reason: "unsupported_term",
    })
  })

  it("rejects raised seniority, leadership, and results", () => {
    expect(checkClaim("Led the migration of the order pipeline to Kafka.", SOURCE)).toEqual({
      ok: false,
      reason: "inflated_claim",
    })
    expect(checkClaim("Award-winning migration of the order pipeline.", SOURCE)).toEqual({
      ok: false,
      reason: "inflated_claim",
    })
  })

  it("accepts a translation that keeps the same level of claim", () => {
    const source = { text: "Gère les équipes et communique avec les clients.", vocabulary: [] }
    expect(checkClaim("Manages the teams and communicates with clients.", source)).toEqual({ ok: true })
    expect(checkClaim("Directs the teams and communicates with clients.", source)).toEqual({
      ok: false,
      reason: "inflated_claim",
    })
    expect(checkClaim("Leads the teams and communicates with clients.", source)).toEqual({
      ok: false,
      reason: "inflated_claim",
    })
  })

  it("rejects contact details absent from the fact", () => {
    expect(checkClaim("Contact me at ada@example.com about Kafka.", SOURCE)).toEqual({
      ok: false,
      reason: "contact_detail",
    })
    expect(checkClaim("See www.example.com for the pipeline.", SOURCE)).toEqual({ ok: false, reason: "contact_detail" })
  })

  it("rejects empty and disproportionately long text", () => {
    expect(checkClaim("   ", SOURCE)).toEqual({ ok: false, reason: "empty" })
    expect(checkClaim("Migrated the pipeline. ".repeat(40), SOURCE)).toEqual({ ok: false, reason: "too_long" })
  })
})

describe("claim text helpers", () => {
  it("normalizes accents, case, and spacing", () => {
    expect(normalizeClaimText("  Géré   l’Équipe ")).toBe("gere l'equipe")
  })

  it("matches whole terms only", () => {
    expect(containsTerm("worked with go and kafka", "Go")).toBe(true)
    expect(containsTerm("worked on google cloud", "Go")).toBe(false)
    expect(containsTerm("used c# daily", "C#")).toBe(true)
  })
})
