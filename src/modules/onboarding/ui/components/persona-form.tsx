"use client"

import Image from "next/image"
import { RotateCcwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Controller } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { PersonaIssue } from "@/modules/agent-persona/@types"
import type { useConfirmPersona } from "@/modules/onboarding/hooks/use-confirm-persona"
import { ConversationLanguageField } from "@/modules/onboarding/ui/components/conversation-language-field"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"

type PersonaFormProps = ReturnType<typeof useConfirmPersona>

export function PersonaForm({ form, onSubmit, isPending, formError, resetToDefaults, catalog }: PersonaFormProps) {
  const t = useTranslations("onboarding.persona")
  const errors = form.formState.errors
  const issueMessage = (message: string | undefined) =>
    message ? t(`issues.${message as PersonaIssue}`, { max: catalog.nameMaxLength }) : undefined

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
      <FormMessage message={formError ? t(`errors.${formError}`) : null} />
      <FieldGroup className="gap-8">
        <Field data-invalid={!!errors.displayName}>
          <FieldLabel htmlFor="persona-name">{t("name.label")}</FieldLabel>
          <Input
            id="persona-name"
            autoComplete="off"
            spellCheck={false}
            className="h-10 rounded-md"
            aria-invalid={!!errors.displayName}
            aria-describedby="persona-name-hint"
            disabled={isPending}
            {...form.register("displayName")}
          />
          <FieldDescription id="persona-name-hint">{t("name.hint", { max: catalog.nameMaxLength })}</FieldDescription>
          <FieldError errors={[errors.displayName && { message: issueMessage(errors.displayName.message) }]} />
        </Field>

        <Controller
          control={form.control}
          name="avatarKey"
          render={({ field }) => (
            <FieldSet data-invalid={!!errors.avatarKey}>
              <FieldLegend>{t("avatar.legend")}</FieldLegend>
              <FieldDescription id="persona-avatar-hint">{t("avatar.hint")}</FieldDescription>
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                inputRef={field.ref}
                disabled={isPending}
                aria-describedby="persona-avatar-hint"
                className="grid-cols-4 gap-2"
              >
                {catalog.avatars.map((avatar) => (
                  <FieldLabel key={avatar.key} htmlFor={`persona-avatar-${avatar.key}`}>
                    <Field className="items-center gap-1.5 px-1 py-2">
                      <RadioGroupItem id={`persona-avatar-${avatar.key}`} value={avatar.key} className="sr-only" />
                      <Image src={avatar.image} alt="" width={56} height={56} unoptimized className="size-12 sm:size-14" />
                      <span className="text-xs text-muted-foreground group-has-data-checked/field-label:text-foreground">
                        {avatar.label}
                      </span>
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
              <FieldError errors={[errors.avatarKey && { message: issueMessage(errors.avatarKey.message) }]} />
            </FieldSet>
          )}
        />

        <Controller
          control={form.control}
          name="accentColorKey"
          render={({ field }) => (
            <FieldSet data-invalid={!!errors.accentColorKey}>
              <FieldLegend>{t("accent.legend")}</FieldLegend>
              <FieldDescription id="persona-accent-hint">{t("accent.hint")}</FieldDescription>
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                inputRef={field.ref}
                disabled={isPending}
                aria-describedby="persona-accent-hint"
                className="grid-cols-3 gap-2 sm:grid-cols-6"
              >
                {catalog.accentColors.map((color) => (
                  <FieldLabel key={color.key} htmlFor={`persona-accent-${color.key}`}>
                    <Field
                      style={personaAccentStyle(catalog, color.key)}
                      className={cn(PERSONA_ACCENT_CLASS, "items-center gap-1.5 px-1 py-2.5")}
                    >
                      <RadioGroupItem id={`persona-accent-${color.key}`} value={color.key} className="sr-only" />
                      <span
                        aria-hidden="true"
                        className="size-6 rounded-full bg-(--persona-accent) ring-offset-2 ring-offset-background group-has-data-checked/field-label:ring-2 group-has-data-checked/field-label:ring-(--persona-accent)"
                      />
                      <span className="text-xs text-muted-foreground group-has-data-checked/field-label:text-foreground">
                        {t(`accent.options.${color.key}`)}
                      </span>
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
              <FieldError
                errors={[errors.accentColorKey && { message: issueMessage(errors.accentColorKey.message) }]}
              />
            </FieldSet>
          )}
        />

        <Controller
          control={form.control}
          name="personalityPresetKey"
          render={({ field }) => (
            <FieldSet data-invalid={!!errors.personalityPresetKey}>
              <FieldLegend>{t("personality.legend")}</FieldLegend>
              <FieldDescription id="persona-personality-hint">{t("personality.hint")}</FieldDescription>
              <RadioGroup
                name={field.name}
                value={field.value ?? null}
                onValueChange={(value) => field.onChange(value)}
                onBlur={field.onBlur}
                inputRef={field.ref}
                disabled={isPending}
                aria-describedby="persona-personality-hint"
                className="gap-3"
              >
                {catalog.personalityPresets.map((preset) => (
                  <FieldLabel key={preset} htmlFor={`persona-personality-${preset}`}>
                    <Field orientation="horizontal" className="gap-3">
                      <RadioGroupItem id={`persona-personality-${preset}`} value={preset} />
                      <FieldContent>
                        <FieldTitle>{t(`personality.options.${preset}.title`)}</FieldTitle>
                        <FieldDescription className="text-xs">
                          {t(`personality.options.${preset}.description`)}
                        </FieldDescription>
                        <p className="mt-1.5 border-l-2 pl-2.5 text-xs text-pretty text-foreground/80 italic">
                          {t(`personality.options.${preset}.sample`)}
                        </p>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
              <FieldError
                errors={[
                  errors.personalityPresetKey && { message: issueMessage(errors.personalityPresetKey.message) },
                ]}
              />
            </FieldSet>
          )}
        />

        <ConversationLanguageField
          control={form.control}
          languages={catalog.conversationLanguages}
          disabled={isPending}
          errorMessage={issueMessage(errors.conversationLanguage?.message)}
        />
      </FieldGroup>

      <div className="flex flex-col gap-3 border-t pt-8">
        <p className="text-sm text-pretty text-muted-foreground">{t("boundaryNote")}</p>
        <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {isPending ? t("pending") : t("submit")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-10 w-full rounded-md text-muted-foreground"
          disabled={isPending}
          onClick={resetToDefaults}
        >
          <RotateCcwIcon data-icon="inline-start" />
          {t("reset")}
        </Button>
      </div>
    </form>
  )
}
