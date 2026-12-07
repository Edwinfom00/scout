"use client"

import Link from "next/link"
import { FormMessage } from "@/components/shared/form-message"
import { PasswordInput } from "@/components/shared/password-input"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { SIGN_IN_COPY } from "@/modules/identity/constants/copy"
import { AUTH_ROUTES } from "@/modules/identity/constants/routes"
import type { usePasswordSignIn } from "@/modules/identity/hooks/use-password-sign-in"
import { EmailField } from "@/modules/identity/ui/components/email-field"
import { SubmitButton } from "@/modules/identity/ui/components/submit-button"

type PasswordSignInFormProps = ReturnType<typeof usePasswordSignIn>

export function PasswordSignInForm({ form, onSubmit, isPending, formError }: PasswordSignInFormProps) {
  const { errors } = form.formState

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormMessage message={formError} />
      <FieldGroup className="gap-4">
        <EmailField id="sign-in-email" error={errors.email} disabled={isPending} {...form.register("email")} />
        <Field data-invalid={!!errors.password}>
          <div className="flex items-center justify-between gap-4">
            <FieldLabel htmlFor="sign-in-password">{SIGN_IN_COPY.passwordLabel}</FieldLabel>
            <Link
              href={AUTH_ROUTES.forgotPassword}
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {SIGN_IN_COPY.forgotPassword}
            </Link>
          </div>
          <PasswordInput
            id="sign-in-password"
            autoComplete="current-password"
            placeholder={SIGN_IN_COPY.passwordPlaceholder}
            aria-invalid={!!errors.password}
            disabled={isPending}
            {...form.register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
      </FieldGroup>
      <SubmitButton isPending={isPending} label={SIGN_IN_COPY.submit} pendingLabel={SIGN_IN_COPY.pending} />
    </form>
  )
}
