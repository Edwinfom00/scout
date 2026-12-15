import { describe, expect, it } from "vitest"
import { descriptionBlocksOf } from "@/modules/matching/hooks/description-blocks"

describe("descriptionBlocksOf", () => {
  it("splits headings, paragraphs and lists from flattened source html", () => {
    const text = [
      "About Ramp",
      "Ramp is building the smart infrastructure for finance teams.",
      "What You'll Do",
      "•",
      "Design and build backend services.",
      "•",
      "Own projects from problem definition to launch.",
      "What You'll Need:",
      "• Experience operating production systems.",
    ].join("\n")

    expect(descriptionBlocksOf(text)).toEqual([
      { kind: "heading", text: "About Ramp" },
      { kind: "paragraph", text: "Ramp is building the smart infrastructure for finance teams." },
      { kind: "heading", text: "What You'll Do" },
      { kind: "list", items: ["Design and build backend services.", "Own projects from problem definition to launch."] },
      { kind: "heading", text: "What You'll Need" },
      { kind: "list", items: ["Experience operating production systems."] },
    ])
  })

  it("keeps sentences and trailing lines as paragraphs", () => {
    expect(descriptionBlocksOf("The problems are high-stakes, data-dense, and unforgiving.\nApply now")).toEqual([
      { kind: "paragraph", text: "The problems are high-stakes, data-dense, and unforgiving." },
      { kind: "paragraph", text: "Apply now" },
    ])
  })

  it("reads dash and numbered markers as list items", () => {
    expect(descriptionBlocksOf("- TypeScript\n- Postgres\n1. Ship\n2) Learn")).toEqual([
      { kind: "list", items: ["TypeScript", "Postgres", "Ship", "Learn"] },
    ])
  })
})
