import { createAvatar } from "@dicebear/core"
import { describe, expect, it } from "vitest"

import { PLUSH_SHAPES, plush, renderAvatar, type PlushTraits } from "@/lib/avatars"
import { mixHex, toHexColor } from "@/lib/avatars/color"

function traitsFor(seed: string, options: Record<string, unknown> = {}): PlushTraits {
  return createAvatar(plush, { seed, ...options }).toJson().extra as unknown as PlushTraits
}

describe("plush avatar style", () => {
  it("is deterministic for a seed", () => {
    expect(createAvatar(plush, { seed: "scout" }).toString()).toBe(createAvatar(plush, { seed: "scout" }).toString())
  })

  it("varies across seeds", () => {
    const shapes = new Set(Array.from({ length: 200 }, (_, index) => traitsFor(`user-${index}`).shape))
    expect(shapes.size).toBe(PLUSH_SHAPES.length)
  })

  it("honors restricted catalogs and probabilities", () => {
    const traits = traitsFor("frog", {
      shape: ["frog"],
      eyes: ["googly"],
      bowtieProbability: 100,
      eyewearProbability: 0,
      headwearProbability: 0,
      bodyColor: ["8fd400"],
    })
    expect(traits).toMatchObject({ shape: "frog", eyes: "googly", bowtie: true, eyewear: null, headwear: null, bodyColor: "#8fd400" })
  })

  it("ignores values outside the catalogs", () => {
    const traits = traitsFor("unsafe", { shape: ["<script>"], bodyColor: ["red\"/><script>"] })
    expect(PLUSH_SHAPES).toContain(traits.shape)
    expect(traits.bodyColor).toMatch(/^#[0-9a-f]{6}$/)
  })

  it("renders untextured output without turbulence filters", () => {
    expect(createAvatar(plush, { seed: "flat", texture: false }).toString()).not.toContain("feTurbulence")
  })
})

describe("renderAvatar", () => {
  it("renders the plush style by default with the requested size", () => {
    const { svg, dataUri } = renderAvatar({ seed: "scout", size: 64 })
    expect(svg).toContain('width="64"')
    expect(svg).toContain("Scout Plush")
    expect(dataUri.startsWith("data:image/svg+xml;utf8,")).toBe(true)
  })

  it("renders bundled DiceBear styles", () => {
    expect(renderAvatar({ seed: "scout", style: "bottts" }).svg.startsWith("<svg")).toBe(true)
  })
})

describe("avatar colors", () => {
  it("accepts only six-digit hex colors", () => {
    expect(toHexColor("2F6BFF")).toBe("#2f6bff")
    expect(toHexColor("red")).toBeUndefined()
  })

  it("mixes colors linearly", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080")
  })
})
