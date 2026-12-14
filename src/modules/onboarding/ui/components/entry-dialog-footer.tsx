"use client"

import { SparklesIcon, Trash2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ProfileAssistState, ProfileDialogKind } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"

export type EntryPersistence = {
  isPending: boolean
  error: string | null
  savingLabel: string
  onDelete?: () => void
  deleteLabel: string
}

type EntryDialogFooterProps = {
  kind: ProfileDialogKind
  assist: ProfileAssistState
  describe?: EntryDescribe
  isNew: boolean
  createMore: boolean
  onCreateMoreChange: (value: boolean) => void
  onCancel: () => void
  persistence?: EntryPersistence
}

export function EntryDialogFooter({
  kind,
  assist,
  describe,
  isNew,
  createMore,
  onCreateMoreChange,
  onCancel,
  persistence,
}: EntryDialogFooterProps) {
  const t = useTranslations("onboarding.profile")
  const isSaving = persistence?.isPending ?? false
  const isBusy = isSaving || (describe?.isPending ?? false)
  const switchId = `create-more-${kind}`
  const describeButton = describe ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="rounded-md border text-muted-foreground"
      aria-pressed={describe.isOpen}
      disabled={assist !== "available" || isBusy}
      onClick={describe.toggle}
    >
      <SparklesIcon data-icon="inline-start" className="text-brand" />
      {t("describe.trigger")}
    </Button>
  ) : null

  return (
    <>
      {persistence?.error ? (
        <div className="px-5 pb-2 max-sm:px-4">
          <FormMessage message={persistence.error} />
        </div>
      ) : null}
      <div className="flex flex-row items-center gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mr-auto flex items-center gap-2">
          {describeButton === null ? null : assist === "available" ? (
            describeButton
          ) : (
            <Tooltip>
              <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-md" />}>{describeButton}</TooltipTrigger>
              <TooltipContent className="max-w-64">{t(`describe.unavailable.${assist}`)}</TooltipContent>
            </Tooltip>
          )}
          {persistence?.onDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-md text-destructive hover:text-destructive"
              disabled={isBusy}
              onClick={persistence.onDelete}
            >
              <Trash2Icon data-icon="inline-start" />
              {persistence.deleteLabel}
            </Button>
          ) : null}
        </div>
        {isNew ? (
          <div className="hidden items-center gap-2 sm:flex">
            <Switch id={switchId} size="sm" checked={createMore} onCheckedChange={onCreateMoreChange} />
            <Label htmlFor={switchId} className="text-xs font-normal text-muted-foreground">
              {t(`dialog.createMore.${kind}`)}
            </Label>
          </div>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-md max-sm:hidden"
          disabled={isSaving}
          onClick={onCancel}
        >
          {t("dialog.cancel")}
        </Button>
        <Button
          type="submit"
          size="sm"
          className="rounded-md max-sm:h-9 max-sm:px-4"
          disabled={isBusy}
          aria-busy={isSaving}
        >
          {isSaving ? <Spinner data-icon="inline-start" /> : null}
          {isSaving && persistence ? persistence.savingLabel : isNew ? t(`dialog.add.${kind}`) : t("dialog.save")}
        </Button>
      </div>
    </>
  )
}
