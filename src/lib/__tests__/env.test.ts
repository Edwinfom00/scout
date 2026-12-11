import { describe, expect, it } from "vitest"
import {
  isComposioEnvDeclared,
  isEmailEnvDeclared,
  isTriggerEnvDeclared,
  isUploadThingEnvDeclared,
  parseAuthEnv,
  parseComposioEnv,
  parseConsentEnv,
  parseEmailEnv,
  parseReleaseEnv,
  parseServerEnv,
  parseTriggerEnv,
  parseUploadThingEnv,
} from "@/lib/env"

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

const validAuthEnv = {
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "https://scout.example.com",
  GOOGLE_CLIENT_ID: "google-id",
  GOOGLE_CLIENT_SECRET: "google-secret",
  GITHUB_CLIENT_ID: "github-id",
  GITHUB_CLIENT_SECRET: "github-secret",
}

describe("parseAuthEnv", () => {
  it("accepts a complete auth environment", () => {
    expect(parseAuthEnv(validAuthEnv)).toEqual(validAuthEnv)
  })

  it("rejects a secret shorter than 32 characters", () => {
    expect(() => parseAuthEnv({ ...validAuthEnv, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET/,
    )
  })

  it("rejects a base URL that is not http or https", () => {
    expect(() => parseAuthEnv({ ...validAuthEnv, BETTER_AUTH_URL: "ftp://scout.example.com" })).toThrow(
      /BETTER_AUTH_URL/,
    )
  })

  it.each(["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"])(
    "rejects a missing %s",
    (key) => {
      expect(() => parseAuthEnv({ ...validAuthEnv, [key]: undefined })).toThrow(new RegExp(key))
    },
  )

  it("does not require auth variables for the server environment", () => {
    expect(() => parseServerEnv({ DATABASE_URL: validDatabaseUrl })).not.toThrow()
  })
})

describe("parseEmailEnv", () => {
  it("accepts a Resend key and email domain", () => {
    expect(parseEmailEnv({ RESEND_API_KEY: "re_123", EMAIL_DOMAIN: "scout.dev" })).toEqual({
      RESEND_API_KEY: "re_123",
      EMAIL_DOMAIN: "scout.dev",
    })
  })

  it.each(["localhost", "Scout <no-reply@scout.dev>", "https://scout.dev"])(
    "rejects %s as an email domain",
    (domain) => {
      expect(() => parseEmailEnv({ RESEND_API_KEY: "re_123", EMAIL_DOMAIN: domain })).toThrow(
        /EMAIL_DOMAIN/,
      )
    },
  )

  it("rejects a key that is not a Resend key", () => {
    expect(() => parseEmailEnv({ RESEND_API_KEY: "abc", EMAIL_DOMAIN: "scout.dev" })).toThrow(
      /RESEND_API_KEY/,
    )
  })
})

describe("isEmailEnvDeclared", () => {
  it("is false when no email variable is set", () => {
    expect(isEmailEnvDeclared({})).toBe(false)
    expect(isEmailEnvDeclared({ RESEND_API_KEY: "  ", EMAIL_DOMAIN: "" })).toBe(false)
  })

  it.each([
    { RESEND_API_KEY: "re_123" },
    { EMAIL_DOMAIN: "scout.dev" },
    { RESEND_API_KEY: "re_123", EMAIL_DOMAIN: "scout.dev" },
  ])("is true when any email variable is set: %o", (source) => {
    expect(isEmailEnvDeclared(source)).toBe(true)
  })
})

describe("parseConsentEnv", () => {
  it("disables draft acceptance by default", () => {
    expect(parseConsentEnv({})).toEqual({ CONSENT_DRAFT_ACCEPTANCE: "disabled" })
    expect(parseConsentEnv({ CONSENT_DRAFT_ACCEPTANCE: " " })).toEqual({
      CONSENT_DRAFT_ACCEPTANCE: "disabled",
    })
  })

  it("enables draft acceptance outside production", () => {
    expect(
      parseConsentEnv({ NODE_ENV: "development", CONSENT_DRAFT_ACCEPTANCE: "enabled" }),
    ).toEqual({ CONSENT_DRAFT_ACCEPTANCE: "enabled" })
  })

  it("refuses draft acceptance in production", () => {
    expect(() =>
      parseConsentEnv({ NODE_ENV: "production", CONSENT_DRAFT_ACCEPTANCE: "enabled" }),
    ).toThrow(/CONSENT_DRAFT_ACCEPTANCE/)
  })

  it("rejects unknown values", () => {
    expect(() => parseConsentEnv({ CONSENT_DRAFT_ACCEPTANCE: "true" })).toThrow(
      /CONSENT_DRAFT_ACCEPTANCE/,
    )
  })
})

describe("parseReleaseEnv", () => {
  it("defaults to the development release", () => {
    expect(parseReleaseEnv({})).toEqual({ SCOUT_RELEASE: "development" })
    expect(parseReleaseEnv({ SCOUT_RELEASE: " " })).toEqual({ SCOUT_RELEASE: "development" })
  })

  it("accepts a commit identifier", () => {
    const commit = "7eab310c0ffee0000000000000000000000000aa"
    expect(parseReleaseEnv({ SCOUT_RELEASE: commit })).toEqual({ SCOUT_RELEASE: commit })
  })

  it("rejects values that are not a release identifier", () => {
    expect(() => parseReleaseEnv({ SCOUT_RELEASE: "main; rm -rf /" })).toThrow(/SCOUT_RELEASE/)
  })
})

describe("parseTriggerEnv", () => {
  it.each(["tr_dev_abc123", "tr_prod_abc123", "tr_stg_abc123", "tr_preview_abc123"])(
    "accepts the secret key %s",
    (key) => {
      expect(parseTriggerEnv({ TRIGGER_SECRET_KEY: key })).toEqual({ TRIGGER_SECRET_KEY: key })
    },
  )

  it("rejects a key that is not a Trigger.dev secret key", () => {
    expect(() => parseTriggerEnv({ TRIGGER_SECRET_KEY: "pk_dev_abc123" })).toThrow(/TRIGGER_SECRET_KEY/)
  })
})

describe("isTriggerEnvDeclared", () => {
  it("is false when the secret key is unset or blank", () => {
    expect(isTriggerEnvDeclared({})).toBe(false)
    expect(isTriggerEnvDeclared({ TRIGGER_SECRET_KEY: " " })).toBe(false)
  })

  it("is true when the secret key is set", () => {
    expect(isTriggerEnvDeclared({ TRIGGER_SECRET_KEY: "tr_dev_abc123" })).toBe(true)
  })
})

function encodeUploadThingToken(payload: unknown): string {
  return btoa(JSON.stringify(payload))
}

const validUploadThingToken = encodeUploadThingToken({
  apiKey: "sk_live_abc123",
  appId: "app123",
  regions: ["sea1"],
})

describe("parseUploadThingEnv", () => {
  it("accepts a dashboard token", () => {
    expect(parseUploadThingEnv({ UPLOADTHING_TOKEN: validUploadThingToken })).toEqual({
      UPLOADTHING_TOKEN: validUploadThingToken,
    })
  })

  it.each([
    ["a raw secret key", "sk_live_abc123"],
    ["a token without regions", encodeUploadThingToken({ apiKey: "sk_live_abc123", appId: "app123", regions: [] })],
    ["a token with a non-secret key", encodeUploadThingToken({ apiKey: "pk_abc", appId: "app123", regions: ["sea1"] })],
    ["a token without an app id", encodeUploadThingToken({ apiKey: "sk_live_abc123", regions: ["sea1"] })],
  ])("rejects %s", (_, token) => {
    expect(() => parseUploadThingEnv({ UPLOADTHING_TOKEN: token })).toThrow(/UPLOADTHING_TOKEN/)
  })
})

describe("isUploadThingEnvDeclared", () => {
  it("is false when the token is unset or blank", () => {
    expect(isUploadThingEnvDeclared({})).toBe(false)
    expect(isUploadThingEnvDeclared({ UPLOADTHING_TOKEN: " " })).toBe(false)
  })

  it("is true when the token is set", () => {
    expect(isUploadThingEnvDeclared({ UPLOADTHING_TOKEN: validUploadThingToken })).toBe(true)
  })
})

describe("parseComposioEnv", () => {
  it("accepts a project API key", () => {
    expect(parseComposioEnv({ COMPOSIO_API_KEY: " ak_test " })).toEqual({ COMPOSIO_API_KEY: "ak_test" })
  })

  it("rejects a blank key", () => {
    expect(() => parseComposioEnv({ COMPOSIO_API_KEY: " " })).toThrow(/COMPOSIO_API_KEY/)
  })
})

describe("isComposioEnvDeclared", () => {
  it("is true only when the key is set", () => {
    expect(isComposioEnvDeclared({})).toBe(false)
    expect(isComposioEnvDeclared({ COMPOSIO_API_KEY: " " })).toBe(false)
    expect(isComposioEnvDeclared({ COMPOSIO_API_KEY: "ak_test" })).toBe(true)
  })
})
