import "server-only"
import type { UploadAuthorizer } from "@/lib/uploadthing/upload-route"
import { getSessionForHeaders } from "@/modules/identity/server/queries"

export const authorizeSignedInUploader: UploadAuthorizer = async (request) => {
  const session = await getSessionForHeaders(request.headers)
  return session ? { ownerId: session.user.id } : null
}
