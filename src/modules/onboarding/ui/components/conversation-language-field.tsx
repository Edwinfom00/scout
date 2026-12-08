"use client"

import { useTranslations } from "next-intl"
import { Controller, type Control } from "react-hook-form"
import { CountryFlag, type CountryFlagCode } from "@/components/shared/country-flag"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { ConversationLanguage } from "@/modules/agent-persona/@types"
import type { PersonaChoicesInput } from "@/modules/agent-persona/validators/persona"

const LANGUAGE_FLAGS: Record<ConversationLanguage, CountryFlagCode> = {
  en: "GB",
  fr: "FR",
}

type ConversationLanguageFieldProps = {
  control: Control<PersonaChoicesInput>
  languages: readonly ConversationLanguage[]
  disabled: boolean
  errorMessage?: string
}

export function ConversationLanguageField({
  control,
  languages,
  disabled,
  errorMessage,
}: ConversationLanguageFieldProps) {
  const t = useTranslations("onboarding.persona.language")

  return (
    <Controller
      control={control}
      name="conversationLanguage"
      render={({ field }) => (
        <FieldSet data-invalid={!!errorMessage}>
          <FieldLegend>{t("label")}</FieldLegend>
          <FieldDescription id="persona-language-hint">{t("hint")}</FieldDescription>
          <RadioGroup
            name={field.name}
            value={field.value ?? null}
            onValueChange={(value) => field.onChange(value)}
            onBlur={field.onBlur}
            inputRef={field.ref}
            disabled={disabled}
            aria-describedby="persona-language-hint"
            className="grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {languages.map((language) => (
              <FieldLabel key={language} htmlFor={`persona-language-${language}`}>
                <Field orientation="horizontal" className="items-center gap-3">
                  <CountryFlag country={LANGUAGE_FLAGS[language]} className="h-5 w-7" />
                  <FieldContent>
                    <FieldTitle lang={language}>{t(`options.${language}.native`)}</FieldTitle>
                    <FieldDescription className="text-xs">{t(`options.${language}.label`)}</FieldDescription>
                  </FieldContent>
                  <RadioGroupItem id={`persona-language-${language}`} value={language} aria-invalid={!!errorMessage} />
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
          <FieldError errors={[errorMessage ? { message: errorMessage } : undefined]} />
        </FieldSet>
      )}
    />
  )
}
