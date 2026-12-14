"use client"

import { useId, useState } from "react"
import { Trash2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { ENTRY_DIALOG_BODY_CLASS, ENTRY_DIALOG_FOOTER_CLASS, EntryDialog } from "@/components/shared/entry-dialog"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { SETTINGS_ISSUE_CODES } from "@/modules/settings/constants/settings"

export type SettingsSaveError = "invalid_input" | "unauthenticated" | "store_unavailable" | "unavailable" | "generic"

type SettingsFormDialogProps = {
  open: boolean
  title: string
  description: string
  isDirty: boolean
  isPending: boolean
  error: SettingsSaveError | null
  onClose: () => void
  onSubmit: (event?: React.BaseSyntheticEvent) => void
  onDelete?: () => void
  children: React.ReactNode
}

export function SettingsFormDialog({
  open,
  title,
  description,
  isDirty,
  isPending,
  error,
  onClose,
  onSubmit,
  onDelete,
  children,
}: SettingsFormDialogProps) {
  const t = useTranslations("settings.form")
  const titleId = useId()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  const discard = () => {
    setIsConfirmOpen(false)
    onClose()
  }

  const requestClose = () => {
    if (isPending) return
    if (isDirty) setIsConfirmOpen(true)
    else onClose()
  }

  return (
    <EntryDialog
      open={open}
      title={title}
      description={description}
      breadcrumb={t("breadcrumb")}
      titleFieldId={titleId}
      isExpanded={isExpanded}
      onToggleExpanded={() => setIsExpanded((value) => !value)}
      onRequestClose={requestClose}
      isNew={false}
      isConfirmOpen={isConfirmOpen}
      onConfirmOpenChange={setIsConfirmOpen}
      onSaveDraft={discard}
      onDiscard={discard}
      busy={isPending}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.stopPropagation()
          onSubmit(event)
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className={cn(ENTRY_DIALOG_BODY_CLASS, "gap-4 pt-1 pb-5")}>
          <div className="flex flex-col gap-1">
            <h2 id={titleId} tabIndex={-1} className="text-lg font-semibold outline-none">
              {title}
            </h2>
            <p className="text-sm text-pretty text-muted-foreground">{description}</p>
          </div>
          <FormMessage message={error ? t(`errors.${error}`) : null} />
          {children}
        </div>
        <div className={ENTRY_DIALOG_FOOTER_CLASS}>
          {onDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mr-auto rounded-md text-destructive hover:text-destructive"
              disabled={isPending}
              onClick={onDelete}
            >
              <Trash2Icon data-icon="inline-start" />
              {t("delete")}
            </Button>
          ) : (
            <span className="mr-auto" />
          )}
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
            disabled={isPending}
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

export function useIssueText() {
  const t = useTranslations("settings.issues")
  return (code?: string) => {
    if (!code) return undefined
    return (SETTINGS_ISSUE_CODES as readonly string[]).includes(code) ? t(code as never) : t("required")
  }
}

type FormFieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  className?: string
  children: React.ReactNode
}

export function FormField({ id, label, error, hint, className, children }: FormFieldProps) {
  const issueText = useIssueText()
  return (
    <Field data-invalid={Boolean(error)} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <FieldError>{issueText(error)}</FieldError>
    </Field>
  )
}

export const FORM_CONTROL_CLASS = "h-10 rounded-md"
