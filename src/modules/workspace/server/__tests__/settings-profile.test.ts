import { describe, expect, it } from "vitest"
import type { SignedInAccount } from "@/modules/identity/@types"
import type { ProfileOverview } from "@/modules/onboarding/@types"
import { toSettingsProfile } from "@/modules/workspace/server/settings-profile"

const account: SignedInAccount = {
  name: "Edwin Fom",
  email: "edwin@example.com",
  image: null,
  coverImage: "https://app.ufs.sh/f/cover",
  generatedAvatar: "data:generated",
}

const emptyProfile = { state: "not_confirmed", current: null } as unknown as ProfileOverview

describe("toSettingsProfile", () => {
  it("falls back to the generated avatar and empty profile facts", () => {
    expect(toSettingsProfile(account, emptyProfile)).toEqual({
      name: "Edwin Fom",
      email: "edwin@example.com",
      avatarImage: "data:generated",
      coverImage: "https://app.ufs.sh/f/cover",
      initials: "EF",
      headline: null,
      currentRole: null,
      location: null,
    })
  })

  it("uses the uploaded photo, the headline, and the current role", () => {
    const profile = {
      state: "confirmed",
      current: {
        facts: {
          headline: "  Full-stack developer ",
          experiences: [
            { title: "Intern", organization: "Old Co", current: false, location: "Paris" },
            { title: "Engineer", organization: "Now Co", current: true, location: " Douala " },
          ],
        },
      },
    } as unknown as ProfileOverview
    expect(toSettingsProfile({ ...account, image: "https://app.ufs.sh/f/photo" }, profile)).toMatchObject({
      avatarImage: "https://app.ufs.sh/f/photo",
      headline: "Full-stack developer",
      currentRole: { title: "Engineer", organization: "Now Co" },
      location: "Douala",
    })
  })
})
