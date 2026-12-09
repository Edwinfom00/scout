import { describe, expect, it } from "vitest"
import {
  MAX_DELETE_KEYS,
  MAX_SIGNED_URL_SECONDS,
  isValidDeleteRequest,
  isValidFileKey,
  isValidSignedUrlLifetime,
  unconfiguredFileStorage,
} from "@/lib/uploadthing/file-storage"
import { createInMemoryFileStorage } from "@/lib/uploadthing/in-memory-storage"

const fixedNow = () => new Date("2027-01-01T00:00:00Z")

describe("file storage validation", () => {
  it("accepts provider file keys and rejects paths or blanks", () => {
    expect(isValidFileKey("2e0fdb64-9957-4262-8e45-f372ba903ac8_cv.pdf")).toBe(true)
    expect(isValidFileKey("")).toBe(false)
    expect(isValidFileKey("../secret")).toBe(false)
    expect(isValidFileKey("a/b")).toBe(false)
  })

  it("bounds signed URL lifetimes to whole seconds within the provider maximum", () => {
    expect(isValidSignedUrlLifetime(60)).toBe(true)
    expect(isValidSignedUrlLifetime(MAX_SIGNED_URL_SECONDS)).toBe(true)
    expect(isValidSignedUrlLifetime(0)).toBe(false)
    expect(isValidSignedUrlLifetime(1.5)).toBe(false)
    expect(isValidSignedUrlLifetime(MAX_SIGNED_URL_SECONDS + 1)).toBe(false)
  })

  it("requires between one and the maximum number of valid keys for deletion", () => {
    expect(isValidDeleteRequest(["key_1"])).toBe(true)
    expect(isValidDeleteRequest([])).toBe(false)
    expect(isValidDeleteRequest(["key_1", "a/b"])).toBe(false)
    expect(isValidDeleteRequest(Array.from({ length: MAX_DELETE_KEYS + 1 }, (_, index) => `key_${index}`))).toBe(false)
  })
})

describe("unconfiguredFileStorage", () => {
  it("fails closed for every operation", async () => {
    await expect(unconfiguredFileStorage.createSignedUrl("key_1", 60)).resolves.toEqual({
      ok: false,
      reason: "unconfigured",
    })
    await expect(unconfiguredFileStorage.deleteFiles(["key_1"])).resolves.toEqual({
      ok: false,
      reason: "unconfigured",
    })
    await expect(
      unconfiguredFileStorage.uploadPrivateFile({ name: "a.pdf", contentType: "application/pdf", bytes: new Uint8Array([1]) }),
    ).resolves.toEqual({ ok: false, reason: "unconfigured" })
  })
})

describe("createInMemoryFileStorage", () => {
  it("stores private uploads as signable files", async () => {
    const storage = createInMemoryFileStorage(fixedNow)
    const outcome = await storage.uploadPrivateFile({
      name: "resume.pdf",
      contentType: "application/pdf",
      bytes: new Uint8Array([1, 2]),
    })
    expect(outcome).toEqual({ ok: true, fileKey: "memory_1_resume.pdf" })
    expect(storage.files.has("memory_1_resume.pdf")).toBe(true)
    await expect(storage.createSignedUrl("memory_1_resume.pdf", 60)).resolves.toMatchObject({ ok: true })
  })

  it("signs known files with an expiry and records the lifetime", async () => {
    const storage = createInMemoryFileStorage(fixedNow)
    storage.addFile("key_1")

    const outcome = await storage.createSignedUrl("key_1", 300)

    expect(outcome).toEqual({
      ok: true,
      url: "memory://files/key_1?expires=1798761900000",
      expiresAt: new Date("2027-01-01T00:05:00Z"),
    })
    expect(storage.signedUrls).toEqual([{ fileKey: "key_1", lifetimeSeconds: 300 }])
  })

  it("rejects signing an unknown file and refuses invalid requests", async () => {
    const storage = createInMemoryFileStorage(fixedNow)

    await expect(storage.createSignedUrl("missing", 60)).resolves.toEqual({ ok: false, reason: "rejected" })
    await expect(storage.createSignedUrl("key_1", 0)).resolves.toEqual({ ok: false, reason: "invalid_request" })
    expect(storage.signedUrls).toEqual([])
  })

  it("deletes each known file once and counts only real deletions", async () => {
    const storage = createInMemoryFileStorage(fixedNow)
    storage.addFile("key_1")
    storage.addFile("key_2")

    const outcome = await storage.deleteFiles(["key_1", "key_1", "missing"])

    expect(outcome).toEqual({ ok: true, deletedCount: 1 })
    expect(storage.deletedKeys).toEqual(["key_1"])
    expect([...storage.files]).toEqual(["key_2"])
  })

  it("fails the next call only when asked to", async () => {
    const storage = createInMemoryFileStorage(fixedNow)
    storage.addFile("key_1")
    storage.failNext("unavailable")

    await expect(storage.deleteFiles(["key_1"])).resolves.toEqual({ ok: false, reason: "unavailable" })
    await expect(storage.deleteFiles(["key_1"])).resolves.toEqual({ ok: true, deletedCount: 1 })
  })
})
