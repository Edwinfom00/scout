import { describe, expect, it } from "vitest"
import { SKILL_SUGGESTIONS, SOFT_SKILL_SUGGESTIONS } from "@/modules/professional-profile/constants/profile"
import { resolveSkillIcon, skillIconKey } from "@/modules/onboarding/ui/components/skill-icon"

describe("skill icons", () => {
  it("keeps symbols that tell languages apart", () => {
    expect(["C#", "C++", ".NET", "Node.js", "Next.js", "Négociation"].map(skillIconKey)).toEqual([
      "csharp",
      "cplusplus",
      "net",
      "nodejs",
      "nextjs",
      "negociation",
    ])
  })

  it("gives every catalog skill an icon", () => {
    expect(SKILL_SUGGESTIONS.filter((name) => resolveSkillIcon(name, "hard") === null)).toEqual([])
    expect(SOFT_SKILL_SUGGESTIONS.filter((name) => resolveSkillIcon(name, "soft") === null)).toEqual([])
  })

  it("uses product logos for technologies and symbols for general skills", () => {
    expect(resolveSkillIcon("Next.js")?.type).toBe("brand")
    expect(resolveSkillIcon("node.js", "hard")?.type).toBe("brand")
    expect(resolveSkillIcon("Project management")?.type).toBe("symbol")
    expect(resolveSkillIcon("Communication", "soft")?.type).toBe("symbol")
    expect(resolveSkillIcon("Basket weaving")).toBeNull()
  })
})
