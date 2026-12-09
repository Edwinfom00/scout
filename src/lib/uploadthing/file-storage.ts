export const FILE_STORAGE_FAILURE_REASONS = ["unconfigured", "invalid_request", "rejected", "unavailable"] as const

export type FileStorageFailureReason = (typeof FILE_STORAGE_FAILURE_REASONS)[number]

export type SignedUrlOutcome =
  | { ok: true; url: string; expiresAt: Date }
  | { ok: false; reason: FileStorageFailureReason }

export type DeleteFilesOutcome =
  | { ok: true; deletedCount: number }
  | { ok: false; reason: FileStorageFailureReason }

export type UploadFileOutcome =
  | { ok: true; fileKey: string }
  | { ok: false; reason: FileStorageFailureReason }

export type PrivateFileUpload = {
  name: string
  contentType: string
  bytes: Uint8Array
}

export type FileStorage = {
  createSignedUrl(fileKey: string, lifetimeSeconds: number): Promise<SignedUrlOutcome>
  deleteFiles(fileKeys: readonly string[]): Promise<DeleteFilesOutcome>
  uploadPrivateFile(file: PrivateFileUpload): Promise<UploadFileOutcome>
}

export const FILE_KEY_PATTERN = /^[\w.-]{1,256}$/

export const MIN_SIGNED_URL_SECONDS = 1

export const MAX_SIGNED_URL_SECONDS = 604_800

export const MAX_DELETE_KEYS = 100

export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024

export const UPLOAD_NAME_PATTERN = /^[\w.-]{1,128}$/

export const UPLOAD_CONTENT_TYPE_PATTERN = /^[\w.+-]+\/[\w.+-]+$/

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

export function isValidPrivateUpload(file: PrivateFileUpload): boolean {
  return (
    UPLOAD_NAME_PATTERN.test(file.name) &&
    UPLOAD_CONTENT_TYPE_PATTERN.test(file.contentType) &&
    file.bytes.byteLength > 0 &&
    file.bytes.byteLength <= MAX_UPLOAD_BYTES
  )
}

export const unconfiguredFileStorage: FileStorage = {
  createSignedUrl: async () => ({ ok: false, reason: "unconfigured" }),
  deleteFiles: async () => ({ ok: false, reason: "unconfigured" }),
  uploadPrivateFile: async () => ({ ok: false, reason: "unconfigured" }),
}
