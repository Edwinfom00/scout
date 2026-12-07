import { useTranslations } from "next-intl"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthFieldError } from "@/modules/identity/ui/components/auth-field-error"

type EmailFieldProps = React.ComponentProps<"input"> & {
  id: string
  error?: { message?: string }
}

export function EmailField({ id, error, disabled, ...props }: EmailFieldProps) {
  const t = useTranslations("auth.shared")

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{t("emailLabel")}</FieldLabel>
      <Input
        id={id}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder={t("emailPlaceholder")}
        className="h-10 rounded-md"
        aria-invalid={!!error}
        disabled={disabled}
        {...props}
      />
      <AuthFieldError error={error} />
    </Field>
  )
}
