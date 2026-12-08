import { describe, expect, it } from "vitest"
import { findGutter, layoutPageText, tidyCvText, type PositionedText } from "@/modules/professional-profile/server/cv-layout"

const PAGE_WIDTH = 612

function text(value: string, x: number, y: number, width = value.length * 5, height = 10): PositionedText {
  return { text: value, x, y, width, height }
}

describe("layoutPageText", () => {
  it("keeps a single-column page in reading order and joins items on the same line", () => {
    const page = [
      text("Profile", 50, 700),
      text("Lead", 50, 680, 20),
      text("engineer", 75, 680, 40),
      text("since 2020", 50, 666),
    ]
    expect(layoutPageText(page, PAGE_WIDTH)).toBe("Profile\n\nLead engineer\nsince 2020")
  })

  it("reads the left column before the right column and keeps a full-width header first", () => {
    const page = [
      text("Jane Doe — Senior Logistics Coordinator based in Lyon, open to new roles", 50, 760, 500),
      text("Experience", 50, 700),
      text("Coordinator at Acme", 50, 686),
      text("Managed carriers", 50, 672),
      text("Skills", 380, 700),
      text("SAP", 380, 686),
      text("Excel", 380, 672),
    ]
    const output = layoutPageText(page, PAGE_WIDTH)
    expect(output.indexOf("Jane Doe")).toBe(0)
    expect(output.indexOf("Managed carriers")).toBeLessThan(output.indexOf("Skills"))
    expect(output).not.toContain("Coordinator at Acme SAP")
  })

  it("keeps long left-column lines in their column", () => {
    const page = [
      text("Profile", 40, 700),
      text("Analyst with six years in logistics who turns operations data into", 40, 686, 330),
      text("dashboards that field teams actually use every single morning.", 40, 672, 320),
      text("Experience", 40, 650),
      text("Skills", 400, 700),
      text("SQL, Python", 400, 686),
      text("Power BI", 400, 672),
      text("Languages", 400, 650),
    ]
    const output = layoutPageText(page, PAGE_WIDTH)
    expect(output).toContain("into\ndashboards that field teams")
    expect(output.indexOf("Experience")).toBeLessThan(output.indexOf("Skills"))
  })

  it("keeps a left line that slightly passes the gutter in the left column", () => {
    const page = [
      text("Experience", 40, 700),
      text("Built dashboards", 40, 686),
      text("Automated weekly reports for three warehouses and the board", 40, 672, 352),
      text("Education", 40, 650),
      text("Skills", 400, 700),
      text("SQL", 400, 686),
      text("Python", 400, 672),
      text("Languages", 400, 650),
    ]
    const output = layoutPageText(page, PAGE_WIDTH)
    expect(output).toContain("Automated weekly reports for three warehouses and the board\n\nEducation")
    expect(output).not.toContain("board Python")
    expect(output.indexOf("Education")).toBeLessThan(output.indexOf("Skills"))
  })

  it("keeps a right-aligned date column on the same line as its role", () => {
    const page = [
      text("Data Analyst, Transports Rhone", 40, 700, 160),
      text("2022 - Present", 480, 700, 70),
      text("Built 14 dashboards", 40, 686, 100),
      text("Logistics officer, Groupe Valmy", 40, 664, 160),
      text("2019 - 2022", 480, 664, 60),
      text("Automated weekly reports", 40, 650, 120),
      text("Intern, Nord Fret", 40, 628, 90),
      text("2018", 480, 628, 25),
    ]
    expect(findGutter(page, PAGE_WIDTH)).toBeNull()
    expect(layoutPageText(page, PAGE_WIDTH)).toContain("Data Analyst, Transports Rhone 2022 - Present")
  })

  it("does not split a page whose lines only leave a narrow gap", () => {
    const page = [text("Left", 50, 700, 250), text("Right", 305, 700, 250), text("Next", 50, 686, 250)]
    expect(findGutter(page, PAGE_WIDTH)).toBeNull()
  })

  it("ignores empty items", () => {
    expect(layoutPageText([text("   ", 50, 700)], PAGE_WIDTH)).toBe("")
  })
})

describe("tidyCvText", () => {
  it("normalizes ligatures, control characters, and blank lines, and caps the length", () => {
    expect(tidyCvText(["ﬁnance\u0007  team\n\n\n\nnext"], 100)).toBe("finance team\n\nnext")
    expect(tidyCvText(["a".repeat(50)], 10)).toHaveLength(10)
  })
})
