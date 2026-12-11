"use client"

import Image from "next/image"
import { ArrowRightIcon, HistoryIcon } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { CareerObjectivesController } from "@/modules/onboarding/hooks/use-career-objectives"
import { formatList, formatMoney } from "@/modules/onboarding/ui/components/career-objectives-format"

type BriefRowProps = {
  label: string
  empty: string
  children?: React.ReactNode
}

function BriefRow({ label, empty, children }: BriefRowProps) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 py-3 text-sm first:pt-0 last:pb-0">
      <dt className="text-xs leading-5 font-medium text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 text-pretty break-words", !children && "text-muted-foreground/80 italic")}>
        {children ?? empty}
      </dd>
    </div>
  )
}

type CareerObjectivesBriefProps = {
  controller: CareerObjectivesController
  agentName: string
  agentImage: string | null
}

export function CareerObjectivesBrief({ controller, agentName, agentImage }: CareerObjectivesBriefProps) {
  const t = useTranslations("onboarding.careerObjectives")
  const format = useFormatter()
  const locale = useLocale()
  const { values, current, formError, issues, isPending, restoredAt } = controller
  const roles = values.roles.filter((role) => role.title.trim() !== "")
  const pay = values.compensation
  const minimum = values.compensationEnabled ? formatMoney(locale, pay.currency, pay.minimum) : null
  const target = values.compensationEnabled ? formatMoney(locale, pay.currency, pay.target) : null
  const exclusions = [...values.exclusions.keywords, ...values.exclusions.organizations, ...values.exclusions.industries]
  const focus = [...values.industries, ...values.skills]
  const issueCount = Object.keys(issues).length
  const errorMessage =
    formError === "invalid_input"
      ? t("errors.invalid_input", { count: issueCount })
      : formError
        ? t(`errors.${formError}`)
        : null

  return (
    <aside aria-labelledby="career-brief-title" className="flex flex-col gap-5 rounded-2xl border bg-muted/30 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        {agentImage ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background ring-2 ring-(--persona-accent)">
            <Image src={agentImage} alt="" width={36} height={36} unoptimized className="size-9" />
          </span>
        ) : null}
        <div className="flex min-w-0 flex-col">
          <h2 id="career-brief-title" className="text-sm font-semibold">
            {t("brief.title", { name: agentName })}
          </h2>
          <p className="text-xs text-muted-foreground">{t("brief.subtitle")}</p>
        </div>
      </div>

      <dl className="flex flex-col divide-y">
        <BriefRow label={t("brief.roles")} empty={t("brief.rolesEmpty")}>
          {roles.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {roles.map((role) => (
                <li key={role.id} className="flex flex-col">
                  <span className="font-medium">
                    {role.title}
                    {role.alternativeTitles.length > 0 ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        {t("brief.alsoMatches", { titles: formatList(locale, role.alternativeTitles, "disjunction") })}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {role.seniority.length > 0
                      ? formatList(locale, role.seniority.map((level) => t(`seniority.${level}`)), "disjunction")
                      : t("brief.noSeniority")}
                    {" · "}
                    {t(`priorities.${role.priority}`)}
                  </span>
                </li>
              ))}
            </ul>
          ) : undefined}
        </BriefRow>
        <BriefRow label={t("brief.contract")} empty={t("brief.contractEmpty")}>
          {values.employmentTypes.length > 0
            ? formatList(locale, values.employmentTypes.map((type) => t(`employment.${type}`)), "disjunction")
            : undefined}
        </BriefRow>
        <BriefRow label={t("brief.pay")} empty={values.compensationEnabled ? t("brief.payIncomplete") : t("brief.payOpen")}>
          {minimum ? (
            <span className="flex flex-col">
              <span className="font-medium tabular-nums">
                {target
                  ? t("brief.payRange", { minimum, target, period: t(`pay.per.${pay.period}`) })
                  : t("brief.payMinimum", { minimum, period: t(`pay.per.${pay.period}`) })}
              </span>
              <span className="text-xs text-muted-foreground">{t(`brief.unpublished.${pay.unpublished}`)}</span>
            </span>
          ) : undefined}
        </BriefRow>
        <BriefRow label={t("brief.focus")} empty={t("brief.focusEmpty")}>
          {focus.length > 0 ? formatList(locale, focus) : undefined}
        </BriefRow>
        <BriefRow label={t("brief.never")} empty={t("brief.neverEmpty")}>
          {exclusions.length > 0 ? formatList(locale, exclusions) : undefined}
        </BriefRow>
      </dl>

      <div className="flex flex-col gap-3 border-t pt-5">
        {restoredAt ? (
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <HistoryIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 text-pretty">
              {t("draftRestored", { date: format.dateTime(restoredAt, { dateStyle: "medium", timeStyle: "short" }) })}
            </span>
            <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={controller.discardDraft}>
              {t("discardDraft")}
            </Button>
          </div>
        ) : null}
        <FormMessage message={errorMessage} />
        <Button type="button" size="lg" disabled={isPending} onClick={controller.confirm} className="h-10 w-full">
          {isPending ? t("saving") : current ? t("saveChanges") : t("save")}
          {isPending ? null : <ArrowRightIcon data-icon="inline-end" />}
        </Button>
        {current ? (
          <p className="text-center text-xs text-muted-foreground">
            {t("savedVersion", {
              version: current.version,
              date: format.dateTime(current.confirmedAt, { dateStyle: "medium", timeStyle: "short" }),
            })}
          </p>
        ) : null}
      </div>
    </aside>
  )
}
