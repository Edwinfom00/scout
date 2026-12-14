import "server-only"
import { isValidFileKey } from "@/lib/uploadthing/file-storage"
import { getFileStorage } from "@/lib/uploadthing/storage"
import type { AccountMediaKind } from "@/modules/identity/@types"
import { replaceAccountMedia } from "@/modules/identity/server/account-repository"

const UPLOADED_FILE_HOST = "utfs.io"

const UPLOADED_FILE_HOST_SUFFIX = ".ufs.sh"

const UPLOADED_FILE_PATH = /^\/f\/([^/]+)$/

export function uploadedFileKeyOf(url: string | null): string | null {
  if (!url) return null
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== "https:") return null
  const { hostname } = parsed
  if (hostname !== UPLOADED_FILE_HOST && !hostname.endsWith(UPLOADED_FILE_HOST_SUFFIX)) return null
  const key = UPLOADED_FILE_PATH.exec(parsed.pathname)?.[1] ?? null
  return key && isValidFileKey(key) ? key : null
}

export async function recordAccountMedia(ownerId: string, kind: AccountMediaKind, url: string) {
  const previous = await replaceAccountMedia(ownerId, kind, url)
  const previousKey = uploadedFileKeyOf(previous)
  if (previousKey && previous !== url) await getFileStorage().deleteFiles([previousKey])
  return { url }
}
