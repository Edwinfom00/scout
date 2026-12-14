"use client"

import { useTranslations } from "next-intl"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { AccountMediaKind } from "@/modules/identity/@types"
import { ACCOUNT_MEDIA_ACCEPT } from "@/modules/identity/constants/account"
import { useAccountMediaUpload } from "@/modules/identity/hooks/use-account-media-upload"

type AccountMediaButtonProps = {
  kind: AccountMediaKind
  className?: string
  errorClassName?: string
  children: React.ReactNode
}

export function AccountMediaButton({ kind, className, errorClassName, children }: AccountMediaButtonProps) {
  const t = useTranslations("workspace.settings.media")
  const { inputRef, choose, onFileChange, isUploading, error } = useAccountMediaUpload(kind)

  return (
    <>
      <button
        type="button"
        onClick={choose}
        disabled={isUploading}
        aria-busy={isUploading}
        aria-label={t(`${kind}.change`)}
        className={cn(
          "cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-progress",
          className,
        )}
      >
        {isUploading ? (
          <span className="flex items-center gap-1.5">
            <Spinner data-icon="inline-start" />
            {t("uploading")}
          </span>
        ) : (
          children
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCOUNT_MEDIA_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={onFileChange}
      />
      {error ? (
        <p role="alert" className={cn("text-xs font-medium text-destructive", errorClassName)}>
          {t(`errors.${error}`)}
        </p>
      ) : null}
    </>
  )
}
