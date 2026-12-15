import { z } from "zod"

const MIN_AUTH_SECRET_LENGTH = 32

const serverEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
})

const authEnvSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(MIN_AUTH_SECRET_LENGTH),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
})

const emailEnvSchema = z.object({
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_DOMAIN: z.hostname().regex(/\./),
})

const triggerEnvSchema = z.object({
  TRIGGER_SECRET_KEY: z.string().trim().regex(/^tr_(dev|stg|prod|preview)_\w+$/),
})

const uploadThingTokenPayloadSchema = z.object({
  apiKey: z.string().regex(/^sk_\w+$/),
  appId: z.string().trim().min(1),
  regions: z.array(z.string().trim().min(1)).min(1),
})

function decodeUploadThingToken(token: string): unknown {
  try {
    return JSON.parse(atob(token))
  } catch {
    return null
  }
}

const uploadThingEnvSchema = z.object({
  UPLOADTHING_TOKEN: z
    .string()
    .trim()
    .refine((token) => uploadThingTokenPayloadSchema.safeParse(decodeUploadThingToken(token)).success, {
      message: "Expected the base64 token from the UploadThing dashboard (API keys tab)",
    }),
})

const composioEnvSchema = z.object({
  COMPOSIO_API_KEY: z.string().trim().min(1),
})

const DEVELOPMENT_RELEASE = "development"

const releaseEnvSchema = z
  .object({
    SCOUT_RELEASE: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z
        .string()
        .trim()
        .regex(/^[\w.-]{1,128}$/)
        .default(DEVELOPMENT_RELEASE),
    ),
  })

const DRAFT_ACCEPTANCE_VALUES = ["enabled", "disabled"] as const

const consentEnvSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    CONSENT_DRAFT_ACCEPTANCE: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.enum(DRAFT_ACCEPTANCE_VALUES).default("disabled"),
    ),
  })
  .refine(
    (env) => !(env.NODE_ENV === "production" && env.CONSENT_DRAFT_ACCEPTANCE === "enabled"),
    {
      path: ["CONSENT_DRAFT_ACCEPTANCE"],
      message: "Draft legal documents cannot be accepted when NODE_ENV is production",
    },
  )
  .transform(({ CONSENT_DRAFT_ACCEPTANCE }) => ({ CONSENT_DRAFT_ACCEPTANCE }))

const MAX_ASSIST_OUTPUT_TOKENS = 4096

const MAX_ASSIST_REQUESTS_PER_HOUR = 120

const MAX_CV_IMPORT_OUTPUT_TOKENS = 8192

const PROFILE_ASSIST_REQUIRED_KEYS = [
  "DEEPSEEK_API_KEY",
  "PROFILE_ASSIST_MODEL",
  "PROFILE_ASSIST_MAX_OUTPUT_TOKENS",
  "PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR",
] as const

const profileAssistEnvSchema = z.object({
  DEEPSEEK_API_KEY: z.string().trim().min(1),
  PROFILE_ASSIST_MODEL: z.string().trim().regex(/^[\w.:-]{1,128}$/),
  PROFILE_ASSIST_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(MAX_ASSIST_OUTPUT_TOKENS),
  PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR: z.coerce.number().int().min(1).max(MAX_ASSIST_REQUESTS_PER_HOUR),
  PROFILE_CV_IMPORT_MAX_OUTPUT_TOKENS: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.coerce.number().int().min(64).max(MAX_CV_IMPORT_OUTPUT_TOKENS).optional(),
  ),
})

const MAX_RESUME_ASSIST_OUTPUT_TOKENS = 8192

const MAX_RESUME_DOWNLOAD_URL_SECONDS = 3600

const optionalInteger = (min: number, max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.coerce.number().int().min(min).max(max).optional(),
  )

const resumeEnvSchema = z.object({
  RESUME_ASSIST_MAX_OUTPUT_TOKENS: optionalInteger(256, MAX_RESUME_ASSIST_OUTPUT_TOKENS),
  RESUME_DOWNLOAD_URL_SECONDS: optionalInteger(30, MAX_RESUME_DOWNLOAD_URL_SECONDS),
})

const DISCOVERY_SWITCH_VALUES = ["enabled", "disabled"] as const

const MAX_MATCH_ASSIST_CALLS_PER_RUN = 20

const discoverySwitch = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.enum(DISCOVERY_SWITCH_VALUES).default("disabled"),
)

const discoveryEnvSchema = z
  .object({
    NODE_ENV: z.string().optional(),
    DISCOVERY_UNREVIEWED_SOURCES: discoverySwitch,
    DISCOVERY_SCHEDULED_RUNS: discoverySwitch,
    MATCH_ASSIST_MAX_CALLS_PER_RUN: optionalInteger(1, MAX_MATCH_ASSIST_CALLS_PER_RUN),
  })
  .refine((env) => !(env.NODE_ENV === "production" && env.DISCOVERY_UNREVIEWED_SOURCES === "enabled"), {
    path: ["DISCOVERY_UNREVIEWED_SOURCES"],
    message: "Unreviewed discovery sources cannot be enabled when NODE_ENV is production",
  })
  .transform(({ DISCOVERY_UNREVIEWED_SOURCES, DISCOVERY_SCHEDULED_RUNS, MATCH_ASSIST_MAX_CALLS_PER_RUN }) => ({
    DISCOVERY_UNREVIEWED_SOURCES,
    DISCOVERY_SCHEDULED_RUNS,
    MATCH_ASSIST_MAX_CALLS_PER_RUN,
  }))

export type DiscoveryEnv = z.infer<typeof discoveryEnvSchema>

export type ResumeEnv = z.infer<typeof resumeEnvSchema>

export type ProfileAssistEnv = z.infer<typeof profileAssistEnvSchema>

export type ServerEnv = z.infer<typeof serverEnvSchema>

export type ConsentEnv = z.infer<typeof consentEnvSchema>

export type AuthEnv = z.infer<typeof authEnvSchema>

export type EmailEnv = z.infer<typeof emailEnvSchema>

export type ReleaseEnv = z.infer<typeof releaseEnvSchema>

export type TriggerEnv = z.infer<typeof triggerEnvSchema>

export type UploadThingEnv = z.infer<typeof uploadThingEnvSchema>

export type ComposioEnv = z.infer<typeof composioEnvSchema>

type EnvSource = Record<string, string | undefined>

function parseEnv<Schema extends z.ZodType>(
  schema: Schema,
  label: string,
  source: EnvSource,
): z.infer<Schema> {
  const result = schema.safeParse(source)

  if (!result.success) {
    throw new Error(`Invalid ${label} environment:\n${z.prettifyError(result.error)}`)
  }

  return result.data
}

export function parseServerEnv(source: EnvSource = process.env): ServerEnv {
  return parseEnv(serverEnvSchema, "server", source)
}

export function parseAuthEnv(source: EnvSource = process.env): AuthEnv {
  return parseEnv(authEnvSchema, "auth", source)
}

export function parseEmailEnv(source: EnvSource = process.env): EmailEnv {
  return parseEnv(emailEnvSchema, "email", source)
}

export function parseConsentEnv(source: EnvSource = process.env): ConsentEnv {
  return parseEnv(consentEnvSchema, "consent", source)
}

export function isEmailEnvDeclared(source: EnvSource = process.env): boolean {
  return Object.keys(emailEnvSchema.shape).some((key) => Boolean(source[key]?.trim()))
}

export function isProfileAssistEnvDeclared(source: EnvSource = process.env): boolean {
  return PROFILE_ASSIST_REQUIRED_KEYS.some((key) => Boolean(source[key]?.trim()))
}

export function parseProfileAssistEnv(source: EnvSource = process.env): ProfileAssistEnv {
  return parseEnv(profileAssistEnvSchema, "profile assist", source)
}

export function parseDiscoveryEnv(source: EnvSource = process.env): DiscoveryEnv {
  return parseEnv(discoveryEnvSchema, "discovery", source)
}

export function parseResumeEnv(source: EnvSource = process.env): ResumeEnv {
  return parseEnv(resumeEnvSchema, "resume", source)
}

export function parseReleaseEnv(source: EnvSource = process.env): ReleaseEnv {
  return parseEnv(releaseEnvSchema, "release", source)
}

export function isTriggerEnvDeclared(source: EnvSource = process.env): boolean {
  return Boolean(source.TRIGGER_SECRET_KEY?.trim())
}

export function parseTriggerEnv(source: EnvSource = process.env): TriggerEnv {
  return parseEnv(triggerEnvSchema, "trigger", source)
}

export function isUploadThingEnvDeclared(source: EnvSource = process.env): boolean {
  return Boolean(source.UPLOADTHING_TOKEN?.trim())
}

export function parseUploadThingEnv(source: EnvSource = process.env): UploadThingEnv {
  return parseEnv(uploadThingEnvSchema, "uploadthing", source)
}

export function isComposioEnvDeclared(source: EnvSource = process.env): boolean {
  return Boolean(source.COMPOSIO_API_KEY?.trim())
}

export function parseComposioEnv(source: EnvSource = process.env): ComposioEnv {
  return parseEnv(composioEnvSchema, "composio", source)
}
