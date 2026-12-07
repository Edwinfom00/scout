import "server-only"
import { parseAuthEnv, parseServerEnv, type AuthEnv, type ServerEnv } from "@/lib/env"

let serverEnv: ServerEnv | undefined
let authEnv: AuthEnv | undefined

export function getServerEnv(): ServerEnv {
  serverEnv ??= parseServerEnv()
  return serverEnv
}

export function getAuthEnv(): AuthEnv {
  authEnv ??= parseAuthEnv()
  return authEnv
}
