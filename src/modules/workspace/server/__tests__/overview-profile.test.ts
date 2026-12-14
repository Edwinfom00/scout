import { describe, expect, it } from "vitest"
import type { PersonaCatalog } from "@/modules/agent-persona/@types"
import { initialsOf, toOverviewProfile, type OverviewSources } from "@/modules/workspace/server/overview-profile"

const catalog = {
  avatars: [
    { key: "default", label: "Default", image: "data:default" },
    { key: "fox", label: "Fox", image: "data:fox" },
  ],
  accentColors: [{ key: "cobalt", light: "#2f6bff", dark: "#5b8bff" }],
  defaults: { avatarKey: "default" },
} as unknown as PersonaCatalog

function sources(overrides: Partial<OverviewSources> = {}): OverviewSources {
  return {
    account: { name: "Edwin Fom", email: "edwin@example.com", avatarImage: "data:account", coverImage: null },
    profile: { state: "not_confirmed", current: null },
    objectives: { state: "not_confirmed", current: null },
    geography: { state: "not_confirmed", current: null },
    persona: { state: "not_confirmed", current: null },
    personaCatalog: catalog,
    agent: { state: "not_provisioned", agent: null, activation: null },
    delegation: null,
    ...overrides,
  }
}

describe("toOverviewProfile", () => {
  it("falls back to empty facts when nothing is confirmed", () => {
    const profile = toOverviewProfile(sources())
    expect(profile).toMatchObject({
      name: "Edwin Fom",
      initials: "EF",
      headline: null,
      currentRole: null,
      location: null,
      focus: { roles: [], places: [], arrangements: [], skillCount: 0 },
      agent: null,
    })
  })

  it("orders targets by priority and reads the current role", () => {
    const profile = toOverviewProfile(
      sources({
        profile: {
          state: "confirmed",
          current: {
            facts: {
              headline: "  Full-stack engineer ",
              experiences: [
                { title: "Intern", organization: "Old Co", current: false, location: "Paris" },
                { title: "Engineer", organization: "Now Co", current: true, location: "Douala" },
              ],
              skills: [{}, {}, {}],
            },
          },
        } as unknown as OverviewSources["profile"],
        objectives: {
          state: "confirmed",
          current: {
            objectives: {
              roles: [
                { title: "Backup role", priority: "acceptable" },
                { title: "Main role", priority: "primary" },
              ],
            },
          },
        } as unknown as OverviewSources["objectives"],
        geography: {
          state: "confirmed",
          current: {
            target: {
              workArrangements: ["remote", "hybrid"],
              includes: [
                { place: { name: "Berlin" }, priority: "preferred" },
                { place: { name: "Paris" }, priority: "primary" },
              ],
            },
          },
        } as unknown as OverviewSources["geography"],
      }),
    )
    expect(profile.headline).toBe("Full-stack engineer")
    expect(profile.currentRole).toEqual({ title: "Engineer", organization: "Now Co" })
    expect(profile.location).toBe("Douala")
    expect(profile.focus).toEqual({
      roles: ["Main role", "Backup role"],
      places: ["Paris", "Berlin"],
      arrangements: ["remote", "hybrid"],
      skillCount: 3,
    })
  })

  it("presents the confirmed agent with its mode and falls back to the default avatar", () => {
    const profile = toOverviewProfile(
      sources({
        persona: {
          state: "confirmed",
          current: { displayName: "Nova", avatarKey: "missing", accentColorKey: "cobalt" },
        } as unknown as OverviewSources["persona"],
        agent: { state: "ready" } as unknown as OverviewSources["agent"],
        delegation: { mode: { mode: "copilot" } } as unknown as OverviewSources["delegation"],
      }),
    )
    expect(profile.agent).toEqual({
      name: "Nova",
      avatarImage: "data:default",
      accent: { light: "#2f6bff", dark: "#5b8bff" },
      state: "ready",
      mode: "copilot",
    })
  })
})

describe("initialsOf", () => {
  it("uses the email when the name is blank", () => {
    expect(initialsOf("  ", "zoe@example.com")).toBe("Z")
  })
})
