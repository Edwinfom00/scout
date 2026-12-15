import { describe, expect, it } from "vitest"
import { FLOATING_BAR } from "@/modules/matching/constants/feed"
import { currentPositionOf, floatingVisibilityOf, freshCountOf } from "@/modules/matching/hooks/feed-scroll"

const below = FLOATING_BAR.revealAfter + 200

describe("floatingVisibilityOf", () => {
  it("stays hidden near the top of the feed", () => {
    expect(floatingVisibilityOf(true, FLOATING_BAR.revealAfter - 1, FLOATING_BAR.revealAfter + 100)).toBe(false)
  })

  it("shows when scrolling up and hides when scrolling down", () => {
    expect(floatingVisibilityOf(false, below, below + 50)).toBe(true)
    expect(floatingVisibilityOf(true, below + 50, below)).toBe(false)
  })

  it("keeps its state for small movements", () => {
    expect(floatingVisibilityOf(true, below + 2, below)).toBe(true)
    expect(floatingVisibilityOf(false, below - 2, below)).toBe(false)
  })
})

describe("currentPositionOf", () => {
  const bottoms = [100, 300, 500, 700]
  const bottomAt = (index: number) => bottoms[index]

  it("returns the first card whose bottom is past the anchor", () => {
    expect(currentPositionOf(bottoms.length, bottomAt, 50)).toBe(1)
    expect(currentPositionOf(bottoms.length, bottomAt, 300)).toBe(3)
    expect(currentPositionOf(bottoms.length, bottomAt, 650)).toBe(4)
  })

  it("clamps to the last card and handles an empty list", () => {
    expect(currentPositionOf(bottoms.length, bottomAt, 900)).toBe(4)
    expect(currentPositionOf(0, bottomAt, 0)).toBe(0)
  })
})

describe("freshCountOf", () => {
  it("counts incoming cards that are not in the list yet", () => {
    const current = [{ opportunityId: "a" }, { opportunityId: "b" }]
    const incoming = [{ opportunityId: "c" }, { opportunityId: "a" }, { opportunityId: "d" }]
    expect(freshCountOf(current, incoming)).toBe(2)
    expect(freshCountOf(current, current)).toBe(0)
  })
})
