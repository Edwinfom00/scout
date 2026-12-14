import type { FileRouter } from "uploadthing/next"
import { accountUploadRoutes } from "@/modules/identity/server/upload-routes"

export const uploadRouter = {
  ...accountUploadRoutes,
} satisfies FileRouter

export type UploadRouter = typeof uploadRouter
