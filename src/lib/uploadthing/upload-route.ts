import { createUploadthing } from "uploadthing/next"
import { UploadThingError } from "uploadthing/server"

export const uploadRoute = createUploadthing()

type UploadRouteInput = Parameters<typeof uploadRoute>[0]

export type FileTypeConfig = Exclude<UploadRouteInput, readonly unknown[]>

export type PrivateFileTypeConfig = {
  [FileType in keyof FileTypeConfig]?: Omit<NonNullable<FileTypeConfig[FileType]>, "acl">
}

export type UploadOwner = {
  ownerId: string
}

export type UploadAuthorizer = (request: Request) => Promise<UploadOwner | null>

export const UPLOAD_UNAUTHORIZED_MESSAGE = "Sign in to upload files"

export function withPrivateAcl(config: PrivateFileTypeConfig): FileTypeConfig {
  return Object.fromEntries(
    Object.entries(config).map(([fileType, routeConfig]) => [fileType, { ...routeConfig, acl: "private" }]),
  ) as FileTypeConfig
}

export async function authorizeUpload(authorize: UploadAuthorizer, request: Request): Promise<UploadOwner> {
  const owner = await authorize(request)
  if (!owner) throw new UploadThingError({ code: "FORBIDDEN", message: UPLOAD_UNAUTHORIZED_MESSAGE })
  return { ownerId: owner.ownerId }
}

export function privateUploadRoute(files: PrivateFileTypeConfig, authorize: UploadAuthorizer) {
  return uploadRoute(withPrivateAcl(files)).middleware(({ req }) => authorizeUpload(authorize, req))
}

export type DefaultAclFileTypeConfig = PrivateFileTypeConfig

export function publicUploadRoute(files: DefaultAclFileTypeConfig, authorize: UploadAuthorizer) {
  return uploadRoute(files as FileTypeConfig).middleware(({ req }) => authorizeUpload(authorize, req))
}
