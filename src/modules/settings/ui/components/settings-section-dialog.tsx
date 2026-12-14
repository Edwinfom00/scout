"use client"

import { useState } from "react"
import { SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { ENTRY_DIALOG_BODY_CLASS, ENTRY_DIALOG_FOOTER_CLASS, EntryDialog } from "@/components/shared/entry-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import type { EntryDescribe } from "@/modules/onboarding/hooks/use-entry-describe"

type SettingsSectionDialogProps = {
  open: boolean
  title: string
  description: string
  titleFieldId: string
  isDirty: boolean
  isPending: boolean
  error: string | null
  assist: ProfileAssistState
  describe?: EntryDescribe
  onClose: () => void
  onSubmit: () => void
  children: React.ReactNode
}

export function SettingsSectionDialog({
  open,
  title,
  description,
  titleFieldId,
  isDirty,
  isPending,
  error,
  assist,
  describe,
  onClose,
  onSubmit,
  children,
}: SettingsSectionDialogProps) {
  const t = useTranslations("settings.form")
  const tp = useTranslations("onboarding.profile")
  const [isExpanded, setIsExpanded] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const isBusy = isPending || (describe?.isPending ?? false)

  const close = () => {
    setIsConfirmOpen(false)
    describe?.reset()
    onClose()
  }

  const requestClose = () => {
    if (isBusy) return
    if (isDirty) setIsConfirmOpen(true)
    else close()
  }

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
      {tp("describe.trigger")}
    </Button>
  ) : null

  return (
    <EntryDialog
      open={open}
      title={title}
      description={description}
      breadcrumb={t("breadcrumb")}
      titleFieldId={titleFieldId}
      isExpanded={isExpanded}
      onToggleExpanded={() => setIsExpanded((value) => !value)}
      onRequestClose={requestClose}
      isNew={false}
      isConfirmOpen={isConfirmOpen}
      onConfirmOpenChange={setIsConfirmOpen}
      onSaveDraft={close}
      onDiscard={close}
      busy={isBusy}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onSubmit()
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className={cn(ENTRY_DIALOG_BODY_CLASS, "gap-2 pb-4")}>{children}</div>
        {error ? (
          <div className="px-5 pb-2 max-sm:px-4">
            <FormMessage message={error} />
          </div>
        ) : null}
        <div className={ENTRY_DIALOG_FOOTER_CLASS}>
          <div className="mr-auto">
            {describeButton === null ? null : assist === "available" ? (
              describeButton
            ) : (
              <Tooltip>
                <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-md" />}>
                  {describeButton}
                </TooltipTrigger>
                <TooltipContent className="max-w-64">{tp(`describe.unavailable.${assist}`)}</TooltipContent>
              </Tooltip>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-md max-sm:hidden"
            disabled={isPending}
            onClick={requestClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            className="rounded-md max-sm:h-9 max-sm:px-4"
            disabled={isBusy}
            aria-busy={isPending}
          >
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {isPending ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
    </EntryDialog>
  )
}
