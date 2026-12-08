"use client"

import { SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"
import type { ProfileEntryKind } from "@/modules/professional-profile/@types"

type EntryDialogFooterProps = {
  kind: ProfileEntryKind
  assist: ProfileAssistState
  describe: EntryDescribe
  isNew: boolean
  createMore: boolean
  onCreateMoreChange: (value: boolean) => void
  onCancel: () => void
}

export function EntryDialogFooter({
  kind,
  assist,
  describe,
  isNew,
  createMore,
  onCreateMoreChange,
  onCancel,
}: EntryDialogFooterProps) {
  const t = useTranslations("onboarding.profile")
  const switchId = `create-more-${kind}`
  const describeButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="rounded-md border text-muted-foreground"
      aria-pressed={describe.isOpen}
      disabled={assist !== "available" || describe.isPending}
      onClick={describe.toggle}
    >
      <SparklesIcon data-icon="inline-start" className="text-brand" />
      {t("describe.trigger")}
    </Button>
  )

  return (
    <div className="flex flex-row items-center gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="mr-auto">
        {assist === "available" ? (
          describeButton
        ) : (
          <Tooltip>
            <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-md" />}>{describeButton}</TooltipTrigger>
            <TooltipContent className="max-w-64">{t(`describe.unavailable.${assist}`)}</TooltipContent>
          </Tooltip>
        )}
      </div>
      {isNew ? (
        <div className="hidden items-center gap-2 sm:flex">
          <Switch id={switchId} size="sm" checked={createMore} onCheckedChange={onCreateMoreChange} />
          <Label htmlFor={switchId} className="text-xs font-normal text-muted-foreground">
            {t(`dialog.createMore.${kind}`)}
          </Label>
        </div>
      ) : null}
      <Button type="button" variant="outline" size="sm" className="rounded-md max-sm:hidden" onClick={onCancel}>
        {t("dialog.cancel")}
      </Button>
      <Button type="submit" size="sm" className="rounded-md max-sm:h-9 max-sm:px-4" disabled={describe.isPending}>
        {isNew ? t(`dialog.add.${kind}`) : t("dialog.save")}
      </Button>
    </div>
  )
}
