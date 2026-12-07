"use client"

import { useTranslations } from "next-intl"
import { PasswordInput } from "@/components/shared/password-input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Link } from "@/i18n/navigation"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import type { usePasswordSignIn } from "@/modules/identity/hooks/use-password-sign-in"
import { AuthFieldError } from "@/modules/identity/ui/components/auth-field-error"
import { AuthFormMessage } from "@/modules/identity/ui/components/auth-form-message"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type PasswordSignInFormProps = ReturnType<typeof usePasswordSignIn>

export function PasswordSignInForm({ form, onSubmit, isPending, formError }: PasswordSignInFormProps) {
  const t = useTranslations("auth.signIn")
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <AuthFormMessage message={formError} />
      <FieldGroup className="gap-4">
        <EmailField id="sign-in-email" error={errors.email} disabled={isPending} {...form.register("email")} />
        <Field data-invalid={!!errors.password}>
          <div className="flex items-center justify-between gap-4">
            <FieldLabel htmlFor="sign-in-password">{t("passwordLabel")}</FieldLabel>
            <Link
              href={AUTH_ROUTES.forgotPassword}
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <PasswordInput
            id="sign-in-password"
            autoComplete="current-password"
            placeholder={t("passwordPlaceholder")}
            aria-invalid={!!errors.password}
            disabled={isPending}
            {...form.register("password")}
          />
          <AuthFieldError error={errors.password} />
        </Field>
      </FieldGroup>
      <SubmitButton isPending={isPending} label={t("submit")} pendingLabel={t("pending")} />
    </form>
  )
}
