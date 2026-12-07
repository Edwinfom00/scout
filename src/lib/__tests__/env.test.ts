import { describe, expect, it } from "vitest"
import { parseServerEnv } from "@/lib/env"

const validDatabaseUrl = "postgresql://user:password@host.neon.tech/scout?sslmode=require"

describe("parseServerEnv", () => {
  it("accepts a postgresql database URL", () => {
    expect(parseServerEnv({ DATABASE_URL: validDatabaseUrl })).toEqual({
      DATABASE_URL: validDatabaseUrl,
    })
  })

  it("accepts the postgres protocol alias", () => {
    const url = "postgres://user:password@host.neon.tech/scout"

    expect(parseServerEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url)
  })

  it("rejects a missing database URL", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/)
  })

  it("rejects a non-postgres database URL", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "https://host.neon.tech/scout" })).toThrow(
      /DATABASE_URL/,
    )
  })

  it("does not expose unknown variables", () => {
    const env = parseServerEnv({ DATABASE_URL: validDatabaseUrl, SECRET_TOKEN: "value" })

    expect(env).not.toHaveProperty("SECRET_TOKEN")
  })
})
