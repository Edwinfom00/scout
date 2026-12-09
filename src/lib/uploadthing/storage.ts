import "server-only"
import { getUploadThingEnv } from "@/lib/server-env"
import { unconfiguredFileStorage, type FileStorage } from "@/lib/uploadthing/file-storage"
import { createUploadThingStorage } from "@/lib/uploadthing/uploadthing-storage"

let storage: FileStorage | undefined

export function getFileStorage(): FileStorage {
  if (storage) return storage
  const env = getUploadThingEnv()
  storage = env ? createUploadThingStorage(env) : unconfiguredFileStorage
  return storage
}
