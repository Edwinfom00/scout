import { createUploadRouteHandler } from "@/lib/uploadthing/route-handler"
import { uploadRouter } from "./file-router"

export const { GET, POST } = createUploadRouteHandler(uploadRouter)
