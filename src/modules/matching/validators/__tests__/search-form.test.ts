import { describe, expect, it } from "vitest"
import { searchFormSchema } from "@/modules/matching/validators/search-form"
import { searchTermsSchema } from "@/modules/matching/validators/search"

describe("search form", () => {
  it("accepts no extra terms", () => {
    expect(searchFormSchema.parse({ terms: "  " })).toEqual({ terms: [] })
  })

  it("produces terms the server accepts", () => {
    const values = searchFormSchema.parse({ terms: "rust, platform engineering\nkubernetes" })
    expect(searchTermsSchema.safeParse(values).success).toBe(true)
    expect(values.terms).toEqual(["rust", "platform engineering", "kubernetes"])
  })

  it("rejects too many terms and terms of the wrong length", () => {
    const many = Array.from({ length: 11 }, (_, index) => `term${index}`).join(",")
    expect(searchFormSchema.safeParse({ terms: many }).error?.issues[0]?.message).toBe("tooManyTerms")
    expect(searchFormSchema.safeParse({ terms: "a" }).error?.issues[0]?.message).toBe("termLength")
    expect(searchFormSchema.safeParse({ terms: "x".repeat(61) }).error?.issues[0]?.message).toBe("termLength")
  })
})
