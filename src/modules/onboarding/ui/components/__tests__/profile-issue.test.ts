import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"
import en from "@/i18n/messages/en.json"
import fr from "@/i18n/messages/fr.json"
import { PROFILE_ISSUES } from "@/modules/professional-profile/constants/profile"
import { entryIssuesOf, issueCodeOf } from "@/modules/onboarding/ui/components/profile-issue"

describe("profile issue helpers", () => {
  it("reads a field, an array root, or the first failing array item", () => {
    expect(issueCodeOf({ message: "required" })).toBe("required")
    expect(issueCodeOf({ root: { message: "too_many_entries" } })).toBe("too_many_entries")
    expect(issueCodeOf([undefined, { message: "text_too_long" }])).toBe("text_too_long")
    expect(issueCodeOf(undefined)).toBeNull()
  })

  it("lists entry issues in the order the dialog shows the fields", () => {
    expect(
      entryIssuesOf("experience", {
        endMonth: { message: "end_required" },
        title: { message: "required" },
      }),
    ).toEqual([
      { field: "title", code: "required" },
      { field: "endMonth", code: "end_required" },
    ])
  })
})

describe("profile issue messages", () => {
  const values = { field: "X", max: 120, unit: "month", earliest: 1950, latest: 2030 }

  it.each([
    ["en", en],
    ["fr", fr],
  ] as const)("renders every issue in %s without leaving a placeholder", (locale, messages) => {
    const t = createTranslator({ locale, messages, namespace: "onboarding.profile.issues" })
    for (const code of PROFILE_ISSUES) {
      const text = t(code, values)
      expect(text).not.toMatch(/[{}]/)
      expect(text).not.toBe(`onboarding.profile.issues.${code}`)
    }
  })

  it("names the field and the limit so the person knows what to change", () => {
    const t = createTranslator({ locale: "en", messages: en, namespace: "onboarding.profile" })
    const field = t("issueFields.experience.summary")
    expect(t("issues.text_too_long", { ...values, field, max: 2000 })).toBe(
      "Shorten the description to 2000 characters or fewer.",
    )
    expect(t("issues.date_in_future", { ...values, field: t("issueFields.education.startYear"), unit: "year" })).toBe(
      "Move the start year to this year or earlier.",
    )
  })
})
