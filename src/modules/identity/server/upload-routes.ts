import "server-only"
import { publicUploadRoute } from "@/lib/uploadthing/upload-route"
import type { AccountMediaKind } from "@/modules/identity/@types"
import { ACCOUNT_MEDIA_LIMITS, ACCOUNT_MEDIA_ROUTES } from "@/modules/identity/constants/account"
import { recordAccountMedia } from "@/modules/identity/server/account-media"
import { authorizeSignedInUploader } from "@/modules/identity/server/upload-authorizer"

function accountMediaRoute(kind: AccountMediaKind) {
  return publicUploadRoute({ image: ACCOUNT_MEDIA_LIMITS[kind] }, authorizeSignedInUploader).onUploadComplete(
    ({ metadata, file }) => recordAccountMedia(metadata.ownerId, kind, file.ufsUrl),
  )
}

export const accountUploadRoutes = {
  [ACCOUNT_MEDIA_ROUTES.avatar]: accountMediaRoute("avatar"),
  [ACCOUNT_MEDIA_ROUTES.cover]: accountMediaRoute("cover"),
}
