export const FILE_STORAGE_FAILURE_REASONS = ["unconfigured", "invalid_request", "rejected", "unavailable"] as const

export type FileStorageFailureReason = (typeof FILE_STORAGE_FAILURE_REASONS)[number]

export type SignedUrlOutcome =
  | { ok: true; url: string; expiresAt: Date }
  | { ok: false; reason: FileStorageFailureReason }

export type DeleteFilesOutcome =
  | { ok: true; deletedCount: number }
  | { ok: false; reason: FileStorageFailureReason }

export type FileStorage = {
  createSignedUrl(fileKey: string, lifetimeSeconds: number): Promise<SignedUrlOutcome>
  deleteFiles(fileKeys: readonly string[]): Promise<DeleteFilesOutcome>
}

export const FILE_KEY_PATTERN = /^[\w.-]{1,256}$/

export const MIN_SIGNED_URL_SECONDS = 1

export const MAX_SIGNED_URL_SECONDS = 604_800

export const MAX_DELETE_KEYS = 100

export function isValidFileKey(fileKey: string): boolean {
  return FILE_KEY_PATTERN.test(fileKey)
}

export function isValidSignedUrlLifetime(lifetimeSeconds: number): boolean {
  return (
    Number.isInteger(lifetimeSeconds) &&
    lifetimeSeconds >= MIN_SIGNED_URL_SECONDS &&
    lifetimeSeconds <= MAX_SIGNED_URL_SECONDS
  )
}

export function isValidDeleteRequest(fileKeys: readonly string[]): boolean {
  return fileKeys.length > 0 && fileKeys.length <= MAX_DELETE_KEYS && fileKeys.every(isValidFileKey)
}

export const unconfiguredFileStorage: FileStorage = {
  createSignedUrl: async () => ({ ok: false, reason: "unconfigured" }),
  deleteFiles: async () => ({ ok: false, reason: "unconfigured" }),
}
