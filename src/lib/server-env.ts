import "server-only"
import {
  parseAuthEnv,
  parseEmailEnv,
  parseServerEnv,
  type AuthEnv,
  type EmailEnv,
  type ServerEnv,
} from "@/lib/env"

let serverEnv: ServerEnv | undefined
let authEnv: AuthEnv | undefined
let emailEnv: EmailEnv | undefined

export function getServerEnv(): ServerEnv {
  serverEnv ??= parseServerEnv()
  return serverEnv
}

export function getAuthEnv(): AuthEnv {
  authEnv ??= parseAuthEnv()
  return authEnv
}

export function getEmailEnv(): EmailEnv {
  emailEnv ??= parseEmailEnv()
  return emailEnv
}
