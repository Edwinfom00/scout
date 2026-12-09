import { UTApi, UploadThingError } from "uploadthing/server"
import type { UploadThingEnv } from "@/lib/env"
import {
  isValidDeleteRequest,
  isValidFileKey,
  isValidSignedUrlLifetime,
  type FileStorage,
  type FileStorageFailureReason,
} from "@/lib/uploadthing/file-storage"

type UploadThingApi = Pick<UTApi, "generateSignedURL" | "deleteFiles">

const RETRYABLE_ERROR_CODES = new Set<string>([
  "INTERNAL_SERVER_ERROR",
  "INTERNAL_CLIENT_ERROR",
  "URL_GENERATION_FAILED",
  "UPLOAD_FAILED",
])

export function classifyUploadThingError(
  error: unknown,
): Extract<FileStorageFailureReason, "rejected" | "unavailable"> {
  if (!(error instanceof UploadThingError)) return "unavailable"
  return RETRYABLE_ERROR_CODES.has(error.code) ? "unavailable" : "rejected"
}

export function createUploadThingStorage(
  env: UploadThingEnv,
  api: UploadThingApi = new UTApi({ token: env.UPLOADTHING_TOKEN }),
  now: () => Date = () => new Date(),
): FileStorage {
  return {
    async createSignedUrl(fileKey, lifetimeSeconds) {
      if (!isValidFileKey(fileKey) || !isValidSignedUrlLifetime(lifetimeSeconds)) {
        return { ok: false, reason: "invalid_request" }
      }

      try {
        const issuedAt = now()
        const { ufsUrl } = await api.generateSignedURL(fileKey, { expiresIn: lifetimeSeconds })
        return { ok: true, url: ufsUrl, expiresAt: new Date(issuedAt.getTime() + lifetimeSeconds * 1000) }
      } catch (error) {
        return { ok: false, reason: classifyUploadThingError(error) }
      }
    },

    async deleteFiles(fileKeys) {
      if (!isValidDeleteRequest(fileKeys)) return { ok: false, reason: "invalid_request" }

      try {
        const result = await api.deleteFiles([...fileKeys])
        if (!result.success) return { ok: false, reason: "rejected" }
        return { ok: true, deletedCount: result.deletedCount }
      } catch (error) {
        return { ok: false, reason: classifyUploadThingError(error) }
      }
    },
  }
}
