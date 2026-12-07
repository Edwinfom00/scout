# Forms and buttons

Status: **Established** 2026-12-07 ([ADR 0020](decisions/0020-authentication-ui-and-forms.md)). The reference implementation is `src/modules/identity`.

## Files per form

| File | Holds |
|---|---|
| `validators/<action>.ts` | One Zod schema and `type <Action>Values = z.infer<...>`. Trimming, limits, and messages live in the schema; limits are named constants |
| `hooks/use-<action>.ts` | `"use client"`. Owns form state and submission; returns one object `{ form, onSubmit, isPending, formError, ...helpers }` |
| `ui/components/<action>-form.tsx` | Presentational. Typed as `ReturnType<typeof use<Action>>`; holds no form state |
| `server/actions.ts` | `"use server"` mutations that re-validate `input: unknown` and return a result type. Auth forms are the exception: they call `/api/auth` through the Better Auth client so rate limits apply |

## Hook

- `useForm({ resolver: zodResolver(schema), defaultValues, mode: "onTouched" })`. Code inputs that submit on completion use `mode: "onSubmit"`.
- Submit inside `useTransition`; expose `isPending`.
- Keep `formError` state for a form-level message. Map expected failures to message keys translated through `next-intl` ([ADR 0021](decisions/0021-interface-localization-and-theme.md)); never show raw server or library text.
- Clear secrets after a failure (`form.resetField("password")`, empty code).

## Form component

- `<form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">`, fields in `FieldGroup` and `Field`.
- Each field: `data-invalid` on `Field`; `FieldLabel htmlFor`; `aria-invalid` and `disabled={isPending}` on the control; `FieldError` below. A hint uses `FieldDescription` and `aria-describedby`.
- Form-level messages use `FormMessage` (`src/components/shared/form-message.tsx`), first in the form.
- Passwords use `PasswordInput`; codes use the `InputOTP` primitive with `autoComplete="one-time-code"`.
- Set `autoComplete` and `inputMode` on every identity field (`email`, `name`, `current-password`, `new-password`).
- Copy (labels, placeholders, hints, pending labels, errors) comes from the module's `constants/`, never inline.

## Sizing: md

- Text inputs, password inputs, selects, and primary or full-width buttons are `h-10 rounded-md`. Textareas are `rounded-md`.
- `rounded-full` is only for pill chips, status dots, and avatars.
- Inline actions inside text (links, "Send a new one") use `variant="link"` with `h-auto`.

## Buttons

| Use | Variant |
|---|---|
| The form's one submit action | `default`, `type="submit"`, `w-full` in auth-width forms |
| Provider or equal-weight alternatives | `outline` |
| Secondary navigation (back, use a different email, alternate method) | `ghost` |
| Inline text action | `link` |
| Destructive action | `destructive` |

- One `default` button per form.
- While pending: `disabled`, `aria-busy`, `<Spinner data-icon="inline-start" />`, and the translated pending label. Icons in buttons carry `data-icon="inline-start"` or `"inline-end"`.
- Links styled as buttons use `nativeButton={false}` and `render={<Link href={...} />}` (Base UI), never `asChild`.
- Non-submit buttons inside a form set `type="button"`.
