import { describe, expect, it } from "vitest"
import { buildAnyTermQuery } from "@/modules/opportunity-index/server/lexical-query"

describe("buildAnyTermQuery", () => {
  it("adds normalized title words so French role titles reach English postings", () => {
    const query = buildAnyTermQuery(["Développeur front-end", "Ingénieur full-stack"]) ?? ""
    expect(query).toContain("(developpeur <-> front <-> end)")
    expect(query).toContain("developer:*A")
    expect(query).toContain("engineer:*A")
    expect(query).toContain("frontend:*A")
    expect(query).toContain("(front:A <-> end:A)")
    expect(query).toContain("(full:A <-> stack:A)")
  })

  it("drops short words and stop words from title tokens", () => {
    const query = buildAnyTermQuery(["Développeur d'applications et API"]) ?? ""
    expect(query).not.toMatch(/(^| )d:\*A/)
    expect(query).not.toContain("et:*A")
    expect(query).toContain("api:*A")
  })

  it("keeps terms beyond the first twenty", () => {
    const terms = [...Array.from({ length: 22 }, (_, index) => `Role${index}`), "Ingénieur SaaS"]
    expect(buildAnyTermQuery(terms)).toContain("saas:*A")
  })

  it("returns null without usable terms", () => {
    expect(buildAnyTermQuery(["  ", "--"])).toBeNull()
  })
})
