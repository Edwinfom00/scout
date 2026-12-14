import { describe, expect, it } from "vitest"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"
import { skillAddOutcome } from "@/modules/settings/validators/profile-skills"

describe("skillAddOutcome", () => {
  it("adds a new skill and refuses empty, duplicate, long, or excess ones", () => {
    expect(skillAddOutcome(["TypeScript"], "React")).toBe("added")
    expect(skillAddOutcome([], "   ")).toBe("empty")
    expect(skillAddOutcome(["Réact"], " react ")).toBe("duplicate")
    expect(skillAddOutcome([], "x".repeat(PROFILE_LIMITS.skill + 1))).toBe("too_long")
    expect(skillAddOutcome(Array.from({ length: PROFILE_LIMITS.skills }, (_, index) => `s${index}`), "new")).toBe("full")
  })
})
