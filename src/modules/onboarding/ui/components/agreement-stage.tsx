"use client"

import { useEffect, useRef } from "react"
import { DownloadIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { BaseNoticeDocument, OnboardingOverview } from "@/modules/onboarding/@types"
import { agreementFileRoute } from "@/modules/onboarding/constants/routes"
import { useDocumentReader } from "@/modules/onboarding/hooks/use-document-reader"
import { AgreementAcceptance } from "@/modules/onboarding/ui/components/agreement-acceptance"
import { AgreementReader } from "@/modules/onboarding/ui/components/agreement-reader"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"

type AgreementStageProps = Pick<OnboardingOverview, "agreement" | "persona"> & {
  document: BaseNoticeDocument
}

export function AgreementStage({ agreement, persona, document }: AgreementStageProps) {
  const t = useTranslations("onboarding")
  const ta = useTranslations("onboarding.agreement")
  const containerRef = useRef<HTMLDivElement>(null)
  const agentName = persona.current?.displayName ?? persona.catalog.defaults.displayName
  const { setScroller, read, active, scrollTo } = useDocumentReader(`${document.version}:${document.contentHash}`)
  const needsReconsent = agreement.state === "reconsent_required"

  useEffect(() => {
    containerRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus({ preventScroll: true })
  }, [])

  return (
    <div
      ref={containerRef}
      data-wide-stage=""
      style={personaAccentStyle(persona.catalog, persona.current?.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "flex flex-col gap-8")}
    >
      <StageHeader
        eyebrow={`${t("shell.stepNumber", { number: "10" })} · ${t("stages.agreement")}`}
        title={needsReconsent ? ta("reconsentTitle") : ta("title", { name: agentName })}
        description={needsReconsent ? ta("reconsentDescription") : ta("description", { name: agentName })}
      />

      <div className="flex flex-col gap-3 border-y py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{ta("meta.version", { version: document.version })}</span>
          {document.isDraft ? (
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">{ta("meta.draft")}</Badge>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{ta("meta.sections", { count: document.sections.length })}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{ta("meta.words", { count: agreement.wordCount })}</span>
          <span aria-hidden="true">·</span>
          <span>{ta("meta.language")}</span>
          <span aria-hidden="true">·</span>
          <span>
            {ta("meta.fingerprint")} <span className="font-mono">{document.contentHash.slice(0, 12)}</span>
          </span>
        </p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a href={agreementFileRoute(document.version)} download />}
        >
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          {ta("meta.download")}
        </Button>
      </div>

      {needsReconsent ? (
        <Alert className="rounded-md border-amber-500/40 bg-amber-500/5">
          <RefreshCwIcon aria-hidden="true" />
          <AlertTitle>{ta("reconsent.title")}</AlertTitle>
          <AlertDescription>{ta("reconsent.description")}</AlertDescription>
        </Alert>
      ) : null}

      {document.isDraft ? (
        <Alert className="rounded-md border-amber-500/30 bg-amber-500/5">
          <TriangleAlertIcon aria-hidden="true" className="text-amber-600 dark:text-amber-400" />
          <AlertTitle>{ta("draft.title")}</AlertTitle>
          <AlertDescription>{ta("draft.description")}</AlertDescription>
        </Alert>
      ) : null}

      <AgreementReader document={document} read={read} active={active} onNavigate={scrollTo} scrollerRef={setScroller} />

      <AgreementAcceptance
        key={`${document.version}:${document.contentHash}`}
        document={document}
        agentName={agentName}
        onNavigate={scrollTo}
      />
    </div>
  )
}
