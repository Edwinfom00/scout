import { describe, expect, it } from "vitest"
import { NAME_MAX_LENGTH } from "@/modules/identity/constants/limits"
import { AUTH_VALIDATION_MESSAGES } from "@/modules/identity/constants/messages"
import { accountNameSchema, joinAccountName, splitAccountName } from "@/modules/identity/validators/account-name"

describe("accountNameSchema", () => {
  it("trims and collapses spaces in each part", () => {
    expect(accountNameSchema.parse({ firstName: "  Edwin ", lastName: " Fom   Junior " })).toEqual({
      firstName: "Edwin",
      lastName: "Fom Junior",
    })
  })

  it("requires a first name and allows an empty last name", () => {
    const missing = accountNameSchema.safeParse({ firstName: "   ", lastName: "Fom" })
    expect(missing.success).toBe(false)
    expect(missing.error?.issues[0]?.message).toBe(AUTH_VALIDATION_MESSAGES.nameRequired)
    expect(accountNameSchema.safeParse({ firstName: "Edwin", lastName: "" }).success).toBe(true)
  })

  it("rejects a joined name longer than the account limit", () => {
    const result = accountNameSchema.safeParse({ firstName: "a".repeat(NAME_MAX_LENGTH), lastName: "b" })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(AUTH_VALIDATION_MESSAGES.nameTooLong)
  })
})

describe("account name parts", () => {
  it("splits on the first space and joins back", () => {
    expect(splitAccountName("Edwin Fom Junior")).toEqual({ firstName: "Edwin", lastName: "Fom Junior" })
    expect(splitAccountName("Edwin")).toEqual({ firstName: "Edwin", lastName: "" })
    expect(joinAccountName({ firstName: "Edwin", lastName: "" })).toBe("Edwin")
  })
})
