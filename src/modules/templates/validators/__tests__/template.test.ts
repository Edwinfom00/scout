import { describe, expect, it } from "vitest"
import { renderTemplate, unknownVariablesIn, variablesIn } from "@/modules/templates/validators/template"

describe("template text", () => {
  it("lists variables once and flags unknown ones", () => {
    expect(variablesIn("{{my_name}} {{ my_name }} {{company_name}}")).toEqual(["my_name", "company_name"])
    expect(unknownVariablesIn("{{my_name}} {{phone_number}}")).toEqual(["phone_number"])
  })

  it("renders known values and leaves missing ones visible", () => {
    expect(renderTemplate("Hi {{recipient_name}} from {{my_name}} {{other}}", { my_name: "Ada" })).toBe(
      "Hi {{recipient_name}} from Ada {{other}}",
    )
  })
})
