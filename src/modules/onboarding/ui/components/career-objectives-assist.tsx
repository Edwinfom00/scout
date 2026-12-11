"use client"

import { BriefcaseBusinessIcon, PlusIcon, SparklesIcon, XIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { SuggestedRoleTarget } from "@/modules/targeting/@types"
import type { ProfileAssistState } from "@/modules/onboarding/@types"
import { hasRoleTitle, type CareerObjectivesDraftValues } from "@/modules/onboarding/hooks/career-objectives-draft"
import type { ObjectivesAssist } from "@/modules/onboarding/hooks/use-objectives-assist"
import { formatList } from "@/modules/onboarding/ui/components/career-objectives-format"

type CareerObjectivesAssistProps = {
  assist: ProfileAssistState
  controller: ObjectivesAssist
  values: CareerObjectivesDraftValues
  disabled: boolean
  full: boolean
  onReview: (role: SuggestedRoleTarget) => void
}

export function CareerObjectivesAssistButton({
  assist,
  controller,
  values,
  disabled,
  full,
}: Omit<CareerObjectivesAssistProps, "onReview">) {
  const t = useTranslations("onboarding.careerObjectives.assist")
  if (assist !== "available") return null
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="rounded-md text-muted-foreground"
      disabled={disabled || full || controller.isPending}
      onClick={() => controller.request(values)}
    >
      {controller.isPending ? <Spinner data-icon="inline-start" /> : <SparklesIcon data-icon="inline-start" className="text-brand" />}
      {controller.isPending ? t("pending") : controller.suggestion ? t("again") : t("trigger")}
    </Button>
  )
}

export function CareerObjectivesAssistPanel({ assist, controller, values, disabled, full, onReview }: CareerObjectivesAssistProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const locale = useLocale()
  const roles = controller.suggestion?.roles.filter((role) => !hasRoleTitle(values, role.title)) ?? []

  if (assist !== "available") {
    return <p className="text-xs text-pretty text-muted-foreground">{t(`assist.unavailable.${assist}`)}</p>
  }

  return (
    <div aria-live="polite" className="flex flex-col gap-2">
      {controller.error ? (
        <p className="text-xs text-pretty text-muted-foreground">{t(`assist.errors.${controller.error}`)}</p>
      ) : null}
      {roles.length > 0 ? (
        <div className="flex flex-col overflow-hidden rounded-md border border-brand/25 bg-brand/[0.03] animate-in fade-in-0 slide-in-from-top-1 duration-200">
          <p className="flex items-center gap-1.5 border-b border-brand/15 px-3 py-2 text-xs font-medium">
            <SparklesIcon aria-hidden="true" className="size-3.5 text-brand" />
            {t("assist.title")}
          </p>
          <ul className="flex flex-col">
            {roles.map((role) => (
              <li key={role.title} className="flex items-start gap-3 border-b px-3 py-2.5 last:border-b-0">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5">
                  <BriefcaseBusinessIcon aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{role.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatList(locale, role.seniority.map((level) => t(`seniority.${level}`)), "disjunction")}
                    {role.alternativeTitles.length > 0
                      ? ` · ${t("assist.alsoMatches", { titles: formatList(locale, role.alternativeTitles, "disjunction") })}`
                      : ""}
                  </span>
                  {role.reason ? <span className="text-xs text-pretty text-foreground/75">{role.reason}</span> : null}
                </span>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 rounded-md px-2 text-xs"
                    disabled={disabled || full}
                    onClick={() => onReview(role)}
                  >
                    <PlusIcon data-icon="inline-start" />
                    {t("assist.review")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="rounded-md text-muted-foreground"
                    aria-label={t("assist.dismiss", { title: role.title })}
                    onClick={() => controller.dismissRole(role.title)}
                  >
                    <XIcon />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
