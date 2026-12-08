"use client"

import { useTranslations } from "next-intl"
import { Controller } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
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
import { Spinner } from "@/components/ui/spinner"
import { AI_PROCESSING_DECISIONS } from "@/modules/consent/constants/consent"
import type { useRecordAiConsent } from "@/modules/onboarding/hooks/use-record-ai-consent"

type AiConsentDecisionFormProps = ReturnType<typeof useRecordAiConsent>

export function AiConsentDecisionForm({ form, onSubmit, isPending, formError }: AiConsentDecisionFormProps) {
  const t = useTranslations("onboarding.aiConsent")
  const error = form.formState.errors.decision

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 border-t pt-8">
      <FormMessage message={formError ? t(`errors.${formError}`) : null} />
      <Controller
        control={form.control}
        name="decision"
        render={({ field }) => (
          <FieldSet data-invalid={!!error}>
            <FieldLegend>{t("decision.legend")}</FieldLegend>
            <FieldDescription id="ai-consent-decision-hint">{t("decision.hint")}</FieldDescription>
            <RadioGroup
              name={field.name}
              value={field.value ?? null}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              inputRef={field.ref}
              disabled={isPending}
              aria-invalid={!!error}
              aria-describedby="ai-consent-decision-hint"
              className="gap-3"
            >
              {AI_PROCESSING_DECISIONS.map((decision) => (
                <FieldLabel key={decision} htmlFor={`ai-consent-${decision}`}>
                  <Field orientation="horizontal" data-invalid={!!error} className="gap-3">
                    <RadioGroupItem
                      id={`ai-consent-${decision}`}
                      value={decision}
                      aria-invalid={!!error}
                    />
                    <FieldContent>
                      <FieldTitle>{t(`decision.options.${decision}.title`)}</FieldTitle>
                      <FieldDescription className="text-xs">
                        {t(`decision.options.${decision}.description`)}
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
            <FieldError errors={[error && { message: t("decision.required") }]} />
          </FieldSet>
        )}
      />
      <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
        {isPending ? <Spinner data-icon="inline-start" /> : null}
        {isPending ? t("decision.pending") : t("decision.submit")}
      </Button>
    </form>
  )
}
