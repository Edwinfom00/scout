import { describe, expect, it, vi } from "vitest"
import { UploadThingError } from "uploadthing/server"
import {
  UPLOAD_UNAUTHORIZED_MESSAGE,
  authorizeUpload,
  privateUploadRoute,
  publicUploadRoute,
  withPrivateAcl,
  type UploadAuthorizer,
} from "@/lib/uploadthing/upload-route"

const request = new Request("https://scout.test/api/uploadthing")

describe("withPrivateAcl", () => {
  it("sets a private ACL on every file type and keeps the rest of the config", () => {
    expect(
      withPrivateAcl({
        pdf: { maxFileSize: "8MB", maxFileCount: 1 },
        image: { maxFileSize: "4MB" },
      }),
    ).toEqual({
      pdf: { maxFileSize: "8MB", maxFileCount: 1, acl: "private" },
      image: { maxFileSize: "4MB", acl: "private" },
    })
  })
})

describe("authorizeUpload", () => {
  it("returns only the owner id as upload metadata", async () => {
    const authorize = vi.fn(async () => ({ ownerId: "user_1", extra: "ignored" }))

    await expect(authorizeUpload(authorize, request)).resolves.toEqual({ ownerId: "user_1" })
    expect(authorize).toHaveBeenCalledWith(request)
  })

  it("denies an upload without an owner with a forbidden error", async () => {
    const authorize: UploadAuthorizer = async () => null

    const denial = authorizeUpload(authorize, request)

    await expect(denial).rejects.toBeInstanceOf(UploadThingError)
    await expect(denial).rejects.toMatchObject({ code: "FORBIDDEN", message: UPLOAD_UNAUTHORIZED_MESSAGE })
  })
})

describe("privateUploadRoute", () => {
  it("builds a route whose files are private and whose middleware authorizes the request", async () => {
    const route = privateUploadRoute({ pdf: { maxFileSize: "8MB", maxFileCount: 1 } }, async () => null)
      .onUploadComplete(() => undefined)

    expect(route.routerConfig).toEqual({ pdf: { maxFileSize: "8MB", maxFileCount: 1, acl: "private" } })
    await expect(
      Promise.resolve(route.middleware({ req: request, files: [], input: undefined } as never)),
    ).rejects.toMatchObject({ code: "FORBIDDEN" })
  })
})

describe("publicUploadRoute", () => {
  it("keeps the app default ACL and still authorizes the request", async () => {
    const route = publicUploadRoute({ image: { maxFileSize: "4MB", maxFileCount: 1 } }, async () => null)
      .onUploadComplete(() => undefined)

    expect(route.routerConfig).toEqual({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    await expect(
      Promise.resolve(route.middleware({ req: request, files: [], input: undefined } as never)),
    ).rejects.toMatchObject({ code: "FORBIDDEN" })
  })
})
