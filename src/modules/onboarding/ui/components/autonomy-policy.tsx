"use client"

import { ArrowRightIcon, BadgeCheckIcon, BookOpenTextIcon, FilePenLineIcon, LockIcon, TriangleAlertIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Link, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { POLICY_MIN_PAGES, POLICY_SECTION_KEYS } from "@/modules/delegation/constants/policy"
import { ONBOARDING_ROUTES } from "@/modules/onboarding/constants/routes"
import type { AutonomyBoundariesController } from "@/modules/onboarding/hooks/use-autonomy-boundaries"

const POLICY_SOURCES = ["profile", "resume", "objectives", "geography", "tools", "boundaries", "templates"] as const

type AutonomyPolicyProps = {
  controller: AutonomyBoundariesController
}

function SectionOutline({ dimmed }: { dimmed: boolean }) {
  const t = useTranslations("onboarding.autonomy.policy")
  return (
    <ol className={cn("grid grid-cols-1 gap-x-6 sm:grid-cols-2", dimmed && "opacity-60")}>
      {POLICY_SECTION_KEYS.map((key, index) => (
        <li key={key} className="flex items-center gap-3 border-b py-2 text-sm">
          <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">{String(index + 1).padStart(2, "0")}</span>
          <span className="truncate">{t(`sections.${key}`)}</span>
        </li>
      ))}
    </ol>
  )
}

export function GeneratePolicyButton({
  controller,
  label,
  onGenerated,
}: {
  controller: AutonomyBoundariesController
  label: string
  onGenerated?: () => void
}) {
  const t = useTranslations("onboarding.autonomy")
  const busy = controller.busy === "policy:generate"
  const failure = controller.failure?.target === "policy:generate" ? controller.failure.code : null

  const generate = async () => {
    if (await controller.generatePolicy()) onGenerated?.()
  }

  return (
    <span className="flex flex-col items-start gap-2">
      <Button type="button" onClick={generate} disabled={busy}>
        {busy ? <Spinner data-icon="inline-start" /> : <FilePenLineIcon data-icon="inline-start" aria-hidden="true" />}
        {busy ? t("policy.intro.generating") : label}
      </Button>
      {failure ? (
        <span role="alert" className="text-sm text-destructive">
          {t(`errors.${failure}`)}
        </span>
      ) : null}
    </span>
  )
}

export function AutonomyPolicy({ controller }: AutonomyPolicyProps) {
  const t = useTranslations("onboarding.autonomy.policy")
  const format = useFormatter()
  const router = useRouter()
  const { policy } = controller.view
  const latest = policy.latest
  const openReview = () => router.push(ONBOARDING_ROUTES.policy)

  if (policy.state === "unavailable") {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-3 rounded-md border border-dashed p-4">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">{t("locked.title")}</p>
            <p className="text-sm text-pretty text-muted-foreground">{t("locked.description")}</p>
          </div>
        </div>
        <SectionOutline dimmed />
      </div>
    )
  }

  if (latest === null) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold tracking-[-0.01em]">{t("intro.title")}</h3>
            <p className="text-sm text-pretty text-muted-foreground">
              {t("intro.description", { sections: POLICY_SECTION_KEYS.length, pages: POLICY_MIN_PAGES })}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{t("intro.sourcesLabel")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {POLICY_SOURCES.map((source) => (
                <li key={source} className="rounded-md border bg-muted/30 px-2 py-1 text-xs">
                  {t(`intro.sources.${source}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-1">
            <GeneratePolicyButton controller={controller} label={t("intro.generate")} onGenerated={openReview} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">{t("intro.outlineLabel")}</p>
          <SectionOutline dimmed={false} />
        </div>
      </div>
    )
  }

  const approved = policy.state === "approved"
  const outdated = policy.state === "outdated"
  const status = approved ? "approved" : outdated ? "outdated" : "generated"

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        approved && "border-(--persona-accent)/40 bg-(--persona-accent)/5",
        outdated && "border-amber-500/40 bg-amber-500/5",
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-md border bg-background",
            approved && "border-(--persona-accent)/40 text-(--persona-accent)",
            outdated && "border-amber-500/40 text-amber-600 dark:text-amber-400",
            status === "generated" && "text-muted-foreground",
          )}
        >
          {approved ? (
            <BadgeCheckIcon aria-hidden="true" className="size-5" />
          ) : outdated ? (
            <TriangleAlertIcon aria-hidden="true" className="size-5" />
          ) : (
            <BookOpenTextIcon aria-hidden="true" className="size-5" />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-semibold">{t(`summary.status.${status}`, { version: latest.version })}</p>
          <p className="text-sm text-pretty text-muted-foreground">
            {approved && policy.approval
              ? t("summary.approvedDetail", { date: format.dateTime(policy.approval.approvedAt, { dateStyle: "long" }) })
              : outdated
                ? t("outdated.description")
                : t("summary.generatedDetail")}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {t("meta.pages", { count: latest.pageCount })} · {t("meta.words", { count: latest.wordCount })} ·{" "}
            {t("meta.fingerprint")} <span className="font-mono">{latest.contentHash.slice(0, 12)}</span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        {outdated ? (
          <GeneratePolicyButton controller={controller} label={t("outdated.regenerate")} onGenerated={openReview} />
        ) : (
          <Button variant={approved ? "outline" : "default"} nativeButton={false} render={<Link href={ONBOARDING_ROUTES.policy} />}>
            <BookOpenTextIcon data-icon="inline-start" aria-hidden="true" />
            {approved ? t("summary.read") : t("summary.review")}
          </Button>
        )}
        {approved ? (
          <Button type="button" onClick={controller.finish} disabled={controller.isFinishing}>
            {controller.isFinishing ? <Spinner data-icon="inline-start" /> : null}
            {t("approved.continue")}
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  )
}
