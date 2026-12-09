import { describe, expect, it, vi } from "vitest"
import { UploadThingError } from "uploadthing/server"
import { classifyUploadThingError, createUploadThingStorage } from "@/lib/uploadthing/uploadthing-storage"

const env = { UPLOADTHING_TOKEN: "token" }

const fixedNow = () => new Date("2027-01-01T00:00:00Z")

function createApi() {
  return {
    generateSignedURL: vi.fn(),
    deleteFiles: vi.fn(),
    uploadFiles: vi.fn(),
  }
}

describe("classifyUploadThingError", () => {
  it.each(["BAD_REQUEST", "NOT_FOUND", "FORBIDDEN", "INVALID_SERVER_CONFIG", "MISSING_ENV"] as const)(
    "treats %s as rejected",
    (code) => {
      expect(classifyUploadThingError(new UploadThingError({ code }))).toBe("rejected")
    },
  )

  it.each(["INTERNAL_SERVER_ERROR", "URL_GENERATION_FAILED", "UPLOAD_FAILED"] as const)(
    "treats %s as unavailable",
    (code) => {
      expect(classifyUploadThingError(new UploadThingError({ code }))).toBe("unavailable")
    },
  )

  it("treats unknown errors as unavailable", () => {
    expect(classifyUploadThingError(new TypeError("fetch failed"))).toBe("unavailable")
  })
})

describe("createUploadThingStorage", () => {
  it("generates a signed URL with the requested lifetime and reports its expiry", async () => {
    const api = createApi()
    api.generateSignedURL.mockResolvedValue({ ufsUrl: "https://app.ufs.sh/f/key_1?signature=abc" })

    const outcome = await createUploadThingStorage(env, api, fixedNow).createSignedUrl("key_1", 120)

    expect(outcome).toEqual({
      ok: true,
      url: "https://app.ufs.sh/f/key_1?signature=abc",
      expiresAt: new Date("2027-01-01T00:02:00Z"),
    })
    expect(api.generateSignedURL).toHaveBeenCalledWith("key_1", { expiresIn: 120 })
  })

  it("refuses invalid signing requests without calling the provider", async () => {
    const api = createApi()
    const storage = createUploadThingStorage(env, api, fixedNow)

    await expect(storage.createSignedUrl("a/b", 60)).resolves.toEqual({ ok: false, reason: "invalid_request" })
    await expect(storage.createSignedUrl("key_1", 604_801)).resolves.toEqual({
      ok: false,
      reason: "invalid_request",
    })
    expect(api.generateSignedURL).not.toHaveBeenCalled()
  })

  it("translates signing failures into outcomes", async () => {
    const api = createApi()
    api.generateSignedURL.mockRejectedValue(new UploadThingError({ code: "INVALID_SERVER_CONFIG" }))

    const outcome = await createUploadThingStorage(env, api, fixedNow).createSignedUrl("key_1", 60)

    expect(outcome).toEqual({ ok: false, reason: "rejected" })
  })

  it("deletes files and returns the provider count", async () => {
    const api = createApi()
    api.deleteFiles.mockResolvedValue({ success: true, deletedCount: 2 })

    const outcome = await createUploadThingStorage(env, api, fixedNow).deleteFiles(["key_1", "key_2"])

    expect(outcome).toEqual({ ok: true, deletedCount: 2 })
    expect(api.deleteFiles).toHaveBeenCalledWith(["key_1", "key_2"])
  })

  it("reports an unsuccessful deletion as rejected and a network failure as unavailable", async () => {
    const api = createApi()
    api.deleteFiles.mockResolvedValueOnce({ success: false, deletedCount: 0 })
    api.deleteFiles.mockRejectedValueOnce(new TypeError("fetch failed"))
    const storage = createUploadThingStorage(env, api, fixedNow)

    await expect(storage.deleteFiles(["key_1"])).resolves.toEqual({ ok: false, reason: "rejected" })
    await expect(storage.deleteFiles(["key_1"])).resolves.toEqual({ ok: false, reason: "unavailable" })
  })

  it("refuses an empty deletion without calling the provider", async () => {
    const api = createApi()

    const outcome = await createUploadThingStorage(env, api, fixedNow).deleteFiles([])

    expect(outcome).toEqual({ ok: false, reason: "invalid_request" })
    expect(api.deleteFiles).not.toHaveBeenCalled()
  })

  it("uploads a private attachment and returns its key", async () => {
    const api = createApi()
    api.uploadFiles.mockResolvedValue({ data: { key: "key_pdf" }, error: null })
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46])

    const outcome = await createUploadThingStorage(env, api, fixedNow).uploadFile({
      name: "resume-v1.pdf",
      contentType: "application/pdf",
      bytes,
    })

    expect(outcome).toEqual({ ok: true, fileKey: "key_pdf" })
    const [file, options] = api.uploadFiles.mock.calls[0]
    expect(file).toMatchObject({ name: "resume-v1.pdf", type: "application/pdf", size: 4 })
    expect(options).toEqual({ contentDisposition: "attachment" })
  })

  it("classifies upload errors and refuses invalid uploads without calling the provider", async () => {
    const api = createApi()
    api.uploadFiles.mockResolvedValueOnce({ data: null, error: { code: "FORBIDDEN", message: "acl" } })
    api.uploadFiles.mockResolvedValueOnce({ data: null, error: { code: "UPLOAD_FAILED", message: "refused" } })
    api.uploadFiles.mockResolvedValueOnce({ data: null, error: { code: "INTERNAL_SERVER_ERROR", message: "down" } })
    api.uploadFiles.mockRejectedValueOnce(new TypeError("fetch failed"))
    const storage = createUploadThingStorage(env, api, fixedNow)
    const file = { name: "resume.pdf", contentType: "application/pdf", bytes: new Uint8Array([1]) }

    await expect(storage.uploadFile(file)).resolves.toEqual({ ok: false, reason: "rejected" })
    await expect(storage.uploadFile(file)).resolves.toEqual({ ok: false, reason: "rejected" })
    await expect(storage.uploadFile(file)).resolves.toEqual({ ok: false, reason: "unavailable" })
    await expect(storage.uploadFile(file)).resolves.toEqual({ ok: false, reason: "unavailable" })
    await expect(storage.uploadFile({ ...file, name: "../x.pdf" })).resolves.toEqual({
      ok: false,
      reason: "invalid_request",
    })
    await expect(storage.uploadFile({ ...file, bytes: new Uint8Array() })).resolves.toEqual({
      ok: false,
      reason: "invalid_request",
    })
    expect(api.uploadFiles).toHaveBeenCalledTimes(4)
  })
})
