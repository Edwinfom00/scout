import {
  isValidDeleteRequest,
  isValidFileKey,
  isValidPrivateUpload,
  isValidSignedUrlLifetime,
  type FileStorage,
  type FileStorageFailureReason,
} from "@/lib/uploadthing/file-storage"

export type SignedUrlRecord = {
  fileKey: string
  lifetimeSeconds: number
}

export type InMemoryFileStorage = FileStorage & {
  readonly files: ReadonlySet<string>
  readonly signedUrls: readonly SignedUrlRecord[]
  readonly deletedKeys: readonly string[]
  readonly uploads: ReadonlyMap<string, Uint8Array>
  addFile(fileKey: string): void
  failNext(reason: Exclude<FileStorageFailureReason, "invalid_request">): void
}

export function createInMemoryFileStorage(now: () => Date = () => new Date()): InMemoryFileStorage {
  const files = new Set<string>()
  const signedUrls: SignedUrlRecord[] = []
  const deletedKeys: string[] = []
  const uploads = new Map<string, Uint8Array>()
  let pendingFailure: FileStorageFailureReason | null = null

  function takeFailure(): FileStorageFailureReason | null {
    const failure = pendingFailure
    pendingFailure = null
    return failure
  }

  return {
    files,
    signedUrls,
    deletedKeys,
    uploads,

    addFile(fileKey) {
      files.add(fileKey)
    },

    failNext(reason) {
      pendingFailure = reason
    },

    async createSignedUrl(fileKey, lifetimeSeconds) {
      if (!isValidFileKey(fileKey) || !isValidSignedUrlLifetime(lifetimeSeconds)) {
        return { ok: false, reason: "invalid_request" }
      }
      const failure = takeFailure()
      if (failure) return { ok: false, reason: failure }
      if (!files.has(fileKey)) return { ok: false, reason: "rejected" }

      signedUrls.push({ fileKey, lifetimeSeconds })
      const expiresAt = new Date(now().getTime() + lifetimeSeconds * 1000)
      return { ok: true, url: `memory://files/${fileKey}?expires=${expiresAt.getTime()}`, expiresAt }
    },

    async deleteFiles(fileKeys) {
      if (!isValidDeleteRequest(fileKeys)) return { ok: false, reason: "invalid_request" }
      const failure = takeFailure()
      if (failure) return { ok: false, reason: failure }

      let deletedCount = 0
      for (const fileKey of new Set(fileKeys)) {
        if (files.delete(fileKey)) {
          deletedKeys.push(fileKey)
          deletedCount += 1
        }
      }
      return { ok: true, deletedCount }
    },

    async uploadPrivateFile(file) {
      if (!isValidPrivateUpload(file)) return { ok: false, reason: "invalid_request" }
      const failure = takeFailure()
      if (failure) return { ok: false, reason: failure }

      const fileKey = `memory_${uploads.size + 1}_${file.name}`
      uploads.set(fileKey, file.bytes)
      files.add(fileKey)
      return { ok: true, fileKey }
    },
  }
}
