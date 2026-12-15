import "server-only"
import {
  isComposioEnvDeclared,
  isProfileAssistEnvDeclared,
  isTriggerEnvDeclared,
  isUploadThingEnvDeclared,
  parseAuthEnv,
  parseComposioEnv,
  parseConsentEnv,
  parseDiscoveryEnv,
  parseEmailEnv,
  parseProfileAssistEnv,
  parseReleaseEnv,
  parseResumeEnv,
  parseServerEnv,
  parseTriggerEnv,
  parseUploadThingEnv,
  type AuthEnv,
  type ComposioEnv,
  type ConsentEnv,
  type DiscoveryEnv,
  type EmailEnv,
  type ProfileAssistEnv,
  type ReleaseEnv,
  type ResumeEnv,
  type ServerEnv,
  type TriggerEnv,
  type UploadThingEnv,
} from "@/lib/env"

let serverEnv: ServerEnv | undefined
let authEnv: AuthEnv | undefined
let emailEnv: EmailEnv | undefined
let consentEnv: ConsentEnv | undefined
let releaseEnv: ReleaseEnv | undefined
let profileAssistEnv: ProfileAssistEnv | undefined
let triggerEnv: TriggerEnv | undefined
let uploadThingEnv: UploadThingEnv | undefined
let resumeEnv: ResumeEnv | undefined
let composioEnv: ComposioEnv | undefined
let discoveryEnv: DiscoveryEnv | undefined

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

export function getConsentEnv(): ConsentEnv {
  consentEnv ??= parseConsentEnv()
  return consentEnv
}

export function getProfileAssistEnv(): ProfileAssistEnv | null {
  if (!isProfileAssistEnvDeclared()) return null
  profileAssistEnv ??= parseProfileAssistEnv()
  return profileAssistEnv
}

export function getReleaseEnv(): ReleaseEnv {
  releaseEnv ??= parseReleaseEnv()
  return releaseEnv
}

export function getTriggerEnv(): TriggerEnv | null {
  if (!isTriggerEnvDeclared()) return null
  triggerEnv ??= parseTriggerEnv()
  return triggerEnv
}

export function getUploadThingEnv(): UploadThingEnv | null {
  if (!isUploadThingEnvDeclared()) return null
  uploadThingEnv ??= parseUploadThingEnv()
  return uploadThingEnv
}

export function getResumeEnv(): ResumeEnv {
  resumeEnv ??= parseResumeEnv()
  return resumeEnv
}

export function getComposioEnv(): ComposioEnv | null {
  if (!isComposioEnvDeclared()) return null
  composioEnv ??= parseComposioEnv()
  return composioEnv
}

export function getDiscoveryEnv(): DiscoveryEnv {
  discoveryEnv ??= parseDiscoveryEnv()
  return discoveryEnv
}
