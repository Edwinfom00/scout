import { describe, expect, it } from "vitest"
import { uploadedFileKeyOf } from "@/modules/identity/server/account-media"

describe("uploadedFileKeyOf", () => {
  it("reads the key from UploadThing file URLs", () => {
    expect(uploadedFileKeyOf("https://app123.ufs.sh/f/abcDEF-123.png")).toBe("abcDEF-123.png")
    expect(uploadedFileKeyOf("https://utfs.io/f/abcDEF")).toBe("abcDEF")
  })

  it("ignores other hosts, paths, and schemes so provider avatars are never deleted", () => {
    expect(uploadedFileKeyOf(null)).toBeNull()
    expect(uploadedFileKeyOf("https://lh3.googleusercontent.com/a/photo")).toBeNull()
    expect(uploadedFileKeyOf("https://evilutfs.io/f/abc")).toBeNull()
    expect(uploadedFileKeyOf("https://ufs.sh.example.com/f/abc")).toBeNull()
    expect(uploadedFileKeyOf("http://app123.ufs.sh/f/abc")).toBeNull()
    expect(uploadedFileKeyOf("https://app123.ufs.sh/a/abc")).toBeNull()
    expect(uploadedFileKeyOf("not a url")).toBeNull()
  })
})
