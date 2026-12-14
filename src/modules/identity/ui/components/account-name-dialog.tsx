"use client"

import { useState } from "react"
import { PencilIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAccountName } from "@/modules/identity/hooks/use-account-name"
import { useAuthValidationText } from "@/modules/identity/hooks/use-auth-messages"

type AccountNameDialogProps = {
  name: string
}

export function AccountNameDialog({ name }: AccountNameDialogProps) {
  const t = useTranslations("workspace.settings.name")
  const validationText = useAuthValidationText()
  const [open, setOpen] = useState(false)
  const { form, onSubmit, isPending, formError, reset } = useAccountName({ name, onSaved: () => setOpen(false) })
  const { errors } = form.formState

  const onOpenChange = (next: boolean) => {
    if (isPending) return
    if (next) reset()
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label={t("edit")}
        onClick={() => onOpenChange(true)}
      >
        <PencilIcon />
      </Button>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormMessage message={formError ? t(`errors.${formError}`) : null} />
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(errors.firstName)}>
              <FieldLabel htmlFor="account-first-name">{t("firstName")}</FieldLabel>
              <Input
                id="account-first-name"
                autoComplete="given-name"
                className="h-10 rounded-md"
                aria-invalid={Boolean(errors.firstName)}
                disabled={isPending}
                {...form.register("firstName")}
              />
              <FieldError>{validationText(errors.firstName?.message)}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.lastName)}>
              <FieldLabel htmlFor="account-last-name">{t("lastName")}</FieldLabel>
              <Input
                id="account-last-name"
                autoComplete="family-name"
                className="h-10 rounded-md"
                aria-invalid={Boolean(errors.lastName)}
                disabled={isPending}
                {...form.register("lastName")}
              />
              <FieldError>{validationText(errors.lastName?.message)}</FieldError>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-md"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" className="h-10 rounded-md" disabled={isPending} aria-busy={isPending}>
              {isPending ? <Spinner data-icon="inline-start" /> : null}
              {isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
