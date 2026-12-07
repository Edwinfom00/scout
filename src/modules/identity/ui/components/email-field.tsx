import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AUTH_SHARED_COPY } from "@/modules/identity/constants/copy"

type EmailFieldProps = React.ComponentProps<"input"> & {
  id: string
  error?: { message?: string }
}

export function EmailField({ id, error, disabled, ...props }: EmailFieldProps) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{AUTH_SHARED_COPY.emailLabel}</FieldLabel>
      <Input
        id={id}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder={AUTH_SHARED_COPY.emailPlaceholder}
        className="h-10 rounded-md"
        aria-invalid={!!error}
        disabled={disabled}
        {...props}
      />
      <FieldError errors={[error]} />
    </Field>
  )
}
