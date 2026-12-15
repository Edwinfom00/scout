import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"
import en from "@/i18n/messages/en.json"
import fr from "@/i18n/messages/fr.json"
import {
  ageReferenceOf,
  componentDisplayOf,
  confidenceLevelOf,
  durationPartsOf,
  isOutdatedFreshness,
  monogramOf,
  provenanceMessageOf,
  relevanceOf,
  salaryDisplayOf,
  scoreBandOf,
  usageShareOf,
  websiteHostOf,
} from "@/modules/matching/hooks/opportunity-display"

const published = new Date("2026-12-01T00:00:00Z")
const firstSeen = new Date("2026-12-10T00:00:00Z")

describe("opportunity display", () => {
  it("dates a post from publication, or from the first sighting labeled as such", () => {
    expect(ageReferenceOf({ publishedAt: published, firstSeenAt: firstSeen })).toEqual({ at: published, basis: "published" })
    expect(ageReferenceOf({ publishedAt: null, firstSeenAt: firstSeen })).toEqual({ at: firstSeen, basis: "first_seen" })
  })

  it("formats ages relative to now in both languages", () => {
    const now = new Date("2026-12-15T00:00:00Z")
    for (const [locale, messages] of [["en", en], ["fr", fr]] as const) {
      const t = createTranslator({ locale, messages, namespace: "matching.card" })
      const reference = ageReferenceOf({ publishedAt: null, firstSeenAt: firstSeen })
      const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-5, "day")
      expect(t(`age.${reference.basis}`, { age: relative })).toContain(relative)
    }
    const t = createTranslator({ locale: "en", messages: en, namespace: "matching.card" })
    expect(t("age.first_seen", { age: "5 days ago" })).toBe("First seen 5 days ago")
    expect(now.getTime()).toBeGreaterThan(firstSeen.getTime())
  })

  it("bands relevance scores and clamps them to 0 to 100", () => {
    expect(relevanceOf(104.2)).toBe(100)
    expect(relevanceOf(-3)).toBe(0)
    expect(scoreBandOf(80)).toBe("strong")
    expect(scoreBandOf(50)).toBe("fair")
    expect(scoreBandOf(49)).toBe("weak")
    expect(confidenceLevelOf(0.8)).toBe("high")
    expect(confidenceLevelOf(0.5)).toBe("medium")
    expect(confidenceLevelOf(0.2)).toBe("low")
  })

  it("never labels relevance as a probability", () => {
    for (const messages of [en, fr]) {
      const text = JSON.stringify(messages.matching).toLowerCase()
      expect(text).not.toMatch(/chance of|probabilit|likelihood|chances d/)
    }
  })

  it("labels every outcome in plain language", () => {
    const t = createTranslator({ locale: "en", messages: en, namespace: "matching.outcomes" })
    expect(t("eligible")).toBe("Eligible")
    expect(t("review")).toBe("Needs your review")
    expect(t("excluded")).toBe("Partial match")
  })

  it("shows unpublished pay instead of inventing it", () => {
    expect(salaryDisplayOf(null)).toEqual({ kind: "unpublished" })
    expect(salaryDisplayOf({ minimum: null, maximum: null, currency: "EUR", period: "year" })).toEqual({ kind: "unpublished" })
    expect(salaryDisplayOf({ minimum: 50, maximum: 60, currency: "EUR", period: null }).kind).toBe("range")
    expect(salaryDisplayOf({ minimum: 50, maximum: 50, currency: "EUR", period: "year" }).kind).toBe("exact")
    expect(salaryDisplayOf({ minimum: 50, maximum: null, currency: "EUR", period: "year" }).kind).toBe("from")
    expect(salaryDisplayOf({ minimum: null, maximum: 70, currency: "EUR", period: "year" }).kind).toBe("upTo")
  })

  it("renders provenance labels per channel", () => {
    const t = createTranslator({ locale: "en", messages: en, namespace: "matching.provenance" })
    const label = (channel: "public_ats" | "user_connector" | "user_supplied" | "external_search", provider: string) => {
      const message = provenanceMessageOf({ channel, provider }, "Stripe")
      return t(`labels.${message.key}`, { provider: message.provider, organization: message.organization })
    }
    expect(label("public_ats", "greenhouse")).toBe("Stripe careers via Greenhouse")
    expect(label("user_connector", "linkedin")).toBe("From your LinkedIn connection")
    expect(label("user_connector", "gmail")).toBe("From your Gmail connection")
    expect(label("user_supplied", "manual")).toBe("Added by you")
    expect(label("external_search", "acme")).toBe("Found through acme search")
  })

  it("keeps unknown score components unknown instead of zero", () => {
    expect(componentDisplayOf({ score: null, weight: 8, basis: "no_pay_expectation" })).toEqual({ state: "unknown", weight: 8 })
    expect(componentDisplayOf({ score: 0, weight: 15, basis: "location_excluded" })).toEqual({ state: "known", weight: 15, percent: 0 })
    expect(componentDisplayOf({ score: 0.857, weight: 25, basis: "x" })).toEqual({ state: "known", weight: 25, percent: 86 })
  })

  it("builds a monogram and a host without fetching anything", () => {
    expect(monogramOf("Stripe")).toBe("S")
    expect(monogramOf("the Linear Company")).toBe("TL")
    expect(monogramOf("Électricité de France")).toBe("ÉD")
    expect(websiteHostOf("https://www.stripe.com/jobs")).toBe("stripe.com")
    expect(websiteHostOf("javascript:alert(1)")).toBeNull()
    expect(websiteHostOf(null)).toBeNull()
  })

  it("flags stale and expired listings as possibly outdated", () => {
    expect(isOutdatedFreshness("stale")).toBe(true)
    expect(isOutdatedFreshness("expired")).toBe(true)
    expect(isOutdatedFreshness("aging")).toBe(false)
  })

  it("splits autonomous time into hours and minutes and a share of the ceiling", () => {
    expect(durationPartsOf(18_000)).toEqual({ hours: 5, minutes: 0 })
    expect(durationPartsOf(3_725)).toEqual({ hours: 1, minutes: 2 })
    expect(usageShareOf(9_000, 18_000)).toBe(50)
    expect(usageShareOf(1, 0)).toBe(0)
  })
})
