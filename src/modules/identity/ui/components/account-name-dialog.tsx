"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import {
  ENTRY_DIALOG_BODY_CLASS,
  ENTRY_DIALOG_FOOTER_CLASS,
  ENTRY_DIALOG_INPUT_CLASS,
  EntryDialog,
} from "@/components/shared/entry-dialog"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAccountName } from "@/modules/identity/hooks/use-account-name"
import { useAuthValidationText } from "@/modules/identity/hooks/use-auth-messages"

type AccountNameDialogProps = {
  name: string
  open: boolean
  onClose: () => void
}

const FIRST_NAME_ID = "account-first-name"

export function AccountNameDialog({ name, open, onClose }: AccountNameDialogProps) {
  const t = useTranslations("settings.name")
  const validationText = useAuthValidationText()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const { form, onSubmit, isPending, formError, reset } = useAccountName({ name, onSaved: onClose })
  const { errors, isDirty } = form.formState

  const discard = () => {
    setIsConfirmOpen(false)
    reset()
    onClose()
  }

  const requestClose = () => {
    if (isDirty) setIsConfirmOpen(true)
    else discard()
  }

  return (
    <EntryDialog
      open={open}
      title={t("title")}
      description={t("description")}
      breadcrumb={t("breadcrumb")}
      titleFieldId={FIRST_NAME_ID}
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
      <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className={cn(ENTRY_DIALOG_BODY_CLASS, "gap-1 pb-4")}>
          <p className="pb-2 text-sm text-muted-foreground">{t("description")}</p>
          <FormMessage className="mb-2" message={formError ? t(`errors.${formError}`) : null} />
          <Input
            id={FIRST_NAME_ID}
            autoComplete="given-name"
            placeholder={t("firstName")}
            aria-label={t("firstName")}
            aria-invalid={Boolean(errors.firstName)}
            disabled={isPending}
            className={cn(ENTRY_DIALOG_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
            {...form.register("firstName")}
          />
          <FieldError>{validationText(errors.firstName?.message)}</FieldError>
          <Input
            autoComplete="family-name"
            placeholder={t("lastName")}
            aria-label={t("lastName")}
            aria-invalid={Boolean(errors.lastName)}
            disabled={isPending}
            className={cn(ENTRY_DIALOG_INPUT_CLASS, "h-8 text-[15px] text-foreground/85")}
            {...form.register("lastName")}
          />
          <FieldError>{validationText(errors.lastName?.message)}</FieldError>
        </div>
        <div className={ENTRY_DIALOG_FOOTER_CLASS}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="ml-auto rounded-md max-sm:hidden"
            disabled={isPending}
            onClick={requestClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            className="rounded-md max-sm:ml-auto max-sm:h-9 max-sm:px-4"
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
