"use client"

import { useEffect, useRef, useTransition } from "react"
import { ArrowLeftIcon, DownloadIcon, LanguagesIcon, TriangleAlertIcon } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Link, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { ONBOARDING_ROUTES, policyFileRoute } from "@/modules/onboarding/constants/routes"
import { useAutonomyBoundaries } from "@/modules/onboarding/hooks/use-autonomy-boundaries"
import { useDocumentReader } from "@/modules/onboarding/hooks/use-document-reader"
import { GeneratePolicyButton } from "@/modules/onboarding/ui/components/autonomy-policy"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { PolicyApproval, PolicyReceipt } from "@/modules/onboarding/ui/components/policy-approval"
import { PolicyReader } from "@/modules/onboarding/ui/components/policy-reader"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type PolicyReviewStageProps = Pick<OnboardingOverview, "autonomy" | "persona">

export function PolicyReviewStage({ autonomy, persona }: PolicyReviewStageProps) {
  const t = useTranslations("onboarding")
  const tp = useTranslations("onboarding.autonomy.policy")
  const format = useFormatter()
  const locale = useLocale()
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const controller = useAutonomyBoundaries({ stage: autonomy })
  const [isContinuing, startContinuing] = useTransition()
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const { policy } = controller.view
  const latest = policy.latest
  const { setScroller, read, active, scrollTo } = useDocumentReader(latest?.id ?? null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus()
  }, [])

  const continueOnboarding = () => {
    startContinuing(() => {
      router.push(ONBOARDING_ROUTES.onboarding)
      router.refresh()
    })
  }

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 self-start"
        nativeButton={false}
        render={<Link href={ONBOARDING_ROUTES.onboarding} />}
      >
        <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
        {tp("page.back")}
      </Button>

      <StageHeader
        eyebrow={`${t("shell.stepNumber", { number: "09" })} · ${t("stages.autonomy_boundaries")}`}
        title={tp("page.title", { name: agentName })}
        description={tp("page.description", { name: agentName })}
      />

      {latest ? (
        <>
          <div className="flex flex-col gap-3 border-y py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{tp("meta.version", { version: latest.version })}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{tp("meta.pages", { count: latest.pageCount })}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{tp("meta.words", { count: latest.wordCount })}</span>
              <span aria-hidden="true">·</span>
              <span>{tp("meta.generated", { date: format.dateTime(latest.generatedAt, { dateStyle: "medium" }) })}</span>
              <span aria-hidden="true">·</span>
              <span>
                {tp("meta.fingerprint")} <span className="font-mono">{latest.contentHash.slice(0, 12)}</span>
              </span>
            </p>
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={policyFileRoute(latest.id)} download />}>
              <DownloadIcon data-icon="inline-start" aria-hidden="true" />
              {tp("meta.download")}
            </Button>
          </div>

          {latest.language !== locale && (locale === "en" || locale === "fr") ? (
            <div className="flex flex-col gap-3 rounded-md border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm text-pretty text-muted-foreground">
                <LanguagesIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {tp("language.description", { language: tp(`language.names.${latest.language}`) })}
              </p>
              <GeneratePolicyButton controller={controller} label={tp("language.action", { language: tp(`language.names.${locale}`) })} />
            </div>
          ) : null}

          {policy.state === "outdated" ? (
            <Alert className="rounded-md border-amber-500/40 bg-amber-500/5">
              <TriangleAlertIcon aria-hidden="true" />
              <AlertTitle>{tp("outdated.title")}</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <span>
                  {tp("outdated.description")} {policy.previouslyApproved ? tp("outdated.approvalLost") : null}
                </span>
                <GeneratePolicyButton controller={controller} label={tp("outdated.regenerate")} />
              </AlertDescription>
            </Alert>
          ) : null}

          <PolicyReader
            document={latest.document}
            version={latest.version}
            fingerprint={latest.contentHash}
            read={read}
            active={active}
            onNavigate={scrollTo}
            scrollerRef={setScroller}
          />

          {policy.state === "approved" && policy.approval ? (
            <PolicyReceipt
              policy={latest}
              approval={policy.approval}
              agentName={agentName}
              onContinue={continueOnboarding}
              continuing={isContinuing}
            />
          ) : policy.state === "generated" ? (
            <PolicyApproval key={latest.id} controller={controller} onNavigate={scrollTo} policy={latest} agentName={agentName} />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
