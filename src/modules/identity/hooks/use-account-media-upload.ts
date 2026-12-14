"use client"

import { useRef, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { useUploadThing } from "@/lib/uploadthing/components"
import type { AccountMediaKind } from "@/modules/identity/@types"
import { ACCOUNT_MEDIA_ROUTES } from "@/modules/identity/constants/account"

export type AccountMediaUploadError = "upload_failed" | "too_large" | "unsupported"

export function useAccountMediaUpload(kind: AccountMediaKind) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<AccountMediaUploadError | null>(null)

  const { startUpload, isUploading } = useUploadThing(ACCOUNT_MEDIA_ROUTES[kind], {
    onClientUploadComplete: () => {
      setError(null)
      router.refresh()
    },
    onUploadError: (uploadError) => {
      const code = uploadError.code
      setError(code === "TOO_LARGE" ? "too_large" : code === "BAD_REQUEST" ? "unsupported" : "upload_failed")
    },
  })

  const choose = () => {
    if (!isUploading) inputRef.current?.click()
  }

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError("unsupported")
      return
    }
    setError(null)
    void startUpload([file])
  }

  return { inputRef, choose, onFileChange, isUploading, error }
}
