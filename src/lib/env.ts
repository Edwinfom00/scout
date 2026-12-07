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

export type ServerEnv = z.infer<typeof serverEnvSchema>

export type AuthEnv = z.infer<typeof authEnvSchema>

export type EmailEnv = z.infer<typeof emailEnvSchema>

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

export function isEmailEnvDeclared(source: EnvSource = process.env): boolean {
  return Object.keys(emailEnvSchema.shape).some((key) => Boolean(source[key]?.trim()))
}
