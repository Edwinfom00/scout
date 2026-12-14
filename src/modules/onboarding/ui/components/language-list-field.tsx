"use client"

import { LanguagesIcon, PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useWatch } from "react-hook-form"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { blankLanguage } from "@/modules/onboarding/hooks/profile-entry-values"
import type { ConfirmProfile } from "@/modules/onboarding/hooks/use-confirm-profile"
import { useProfileIssueMessage } from "@/modules/onboarding/ui/components/profile-issue"
import { LANGUAGE_LEVELS, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

type LanguageListFieldProps = Pick<ConfirmProfile, "form" | "languages" | "isPending">

function focusLater(selector: string) {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus())
}

export function LanguageListField({ form, languages, isPending }: LanguageListFieldProps) {
  const t = useTranslations("onboarding.profile")
  const issueMessage = useProfileIssueMessage()
  const errors = form.formState.errors
  const languageValues = useWatch({ control: form.control, name: "languages" }) ?? []

  return (
    <>
      {languages.fields.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {languages.fields.map((field, index) => {
            const level = languageValues[index]?.level ?? ""
            const fieldErrors = errors.languages?.[index]
            return (
              <li key={field.fieldKey} className="flex flex-col gap-1 animate-in fade-in-0 duration-150">
                <div className="flex items-center gap-2">
                  <LanguagesIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <Input
                    id={`profile-language-${index}`}
                    autoComplete="off"
                    maxLength={PROFILE_LIMITS.language}
                    placeholder={t("languages.placeholder")}
                    aria-label={t("languages.name", { number: index + 1 })}
                    aria-invalid={!!fieldErrors?.name}
                    disabled={isPending}
                    className="h-9 min-w-0 flex-1 rounded-md"
                    {...form.register(`languages.${index}.name`)}
                  />
                  <PropertyPicker
                    selected={level}
                    onSelect={(value) =>
                      form.setValue(`languages.${index}.level`, value as (typeof LANGUAGE_LEVELS)[number] | "", {
                        shouldDirty: true,
                      })
                    }
                    placeholder={t("languages.levelLabel")}
                    emptyText={t("dialog.noMatch")}
                    options={[
                      { value: "", label: t("languages.noLevel") },
                      ...LANGUAGE_LEVELS.map((value) => ({ value, label: t(`languages.levels.${value}`) })),
                    ]}
                    render={
                      <button
                        type="button"
                        disabled={isPending}
                        className={cn(PROPERTY_PILL_CLASS, "h-9 shrink-0 rounded-md", !level && "text-muted-foreground")}
                      />
                    }
                  >
                    <span>{level ? t(`languages.levels.${level}`) : t("languages.levelLabel")}</span>
                  </PropertyPicker>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0 rounded-md text-muted-foreground"
                    aria-label={t("languages.remove", { name: languageValues[index]?.name || index + 1 })}
                    disabled={isPending}
                    onClick={() => languages.remove(index)}
                  >
                    <XIcon />
                  </Button>
                </div>
                <FieldError
                  className="pl-5.5"
                  errors={[fieldErrors?.name && { message: issueMessage(fieldErrors.name.message, "language.name") }]}
                />
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">{t("languages.empty")}</p>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start rounded-md"
        disabled={isPending || languages.fields.length >= PROFILE_LIMITS.languages}
        onClick={() => {
          languages.append(blankLanguage(), { shouldFocus: false })
          focusLater(`#profile-language-${languages.fields.length}`)
        }}
      >
        <PlusIcon data-icon="inline-start" />
        {t("languages.add")}
      </Button>
    </>
  )
}
