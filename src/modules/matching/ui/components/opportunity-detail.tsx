import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import type { OpportunityDetail as OpportunityDetailData } from "@/modules/matching/@types"
import { CARD_CLASS, CHIP_CLASS } from "@/modules/matching/constants/feed"
import { isOutdatedFreshness, websiteHostOf } from "@/modules/matching/hooks/opportunity-display"
import { FeedbackHistory } from "@/modules/matching/ui/components/feedback-history"
import { ChangedBadge, FreshnessBadge, VerificationBadge } from "@/modules/matching/ui/components/opportunity-badges"
import { OpportunityAge, StaleWarning } from "@/modules/matching/ui/components/opportunity-card"
import { MobileApplyBar } from "@/modules/matching/ui/components/mobile-apply-bar"
import { OpportunityDescription } from "@/modules/matching/ui/components/opportunity-description"
import { OpportunityDetailActions } from "@/modules/matching/ui/components/opportunity-detail-actions"
import { OpportunityDetailTabs } from "@/modules/matching/ui/components/opportunity-detail-tabs"
import { OpportunityFacts } from "@/modules/matching/ui/components/opportunity-facts"
import {
  FitSummaryCard,
  MatchExplanationCard,
  MatchSignalsCard,
  SemanticAnalysisCard,
} from "@/modules/matching/ui/components/opportunity-match-explanation"
import { useProvenanceLabel } from "@/modules/matching/ui/components/opportunity-provenance"
import { OrganizationLogo } from "@/modules/matching/ui/components/organization-logo"

const APPLY_ANCHOR_ID = "opportunity-apply"

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  )
}

function ItemList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-foreground">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  )
}

function ChipList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item} className={cn(CHIP_CLASS, "bg-muted text-foreground")}>
          {item}
        </li>
      ))}
    </ul>
  )
}

function DescriptionCard({ detail }: { detail: OpportunityDetailData }) {
  const t = useTranslations("matching.detail")
  const listFact = (title: string, items: readonly string[]) => ({
    title,
    value: items.length > 0 ? <ChipList items={items} /> : null,
  })
  const textFact = (title: string, text: string | null) => ({
    title,
    value: text ? <p className="text-sm text-foreground">{text}</p> : null,
  })
  const facts = [
    listFact(t("requiredSkills"), detail.requiredSkills),
    listFact(t("preferredSkills"), detail.preferredSkills),
    listFact(t("languages"), detail.languages),
    textFact(t("education"), detail.education),
    textFact(t("sponsorship"), detail.sponsorship === "unknown" ? null : t(`sponsorshipValues.${detail.sponsorship as "unknown"}`)),
  ]
  const stated = facts.filter((fact) => fact.value !== null)
  const unstated = facts.filter((fact) => fact.value === null).map((fact) => fact.title)

  return (
    <section aria-labelledby="opportunity-description-title" className={`${CARD_CLASS} flex flex-col gap-6 p-5 sm:p-8`}>
      <h2 id="opportunity-description-title" className="text-lg font-semibold text-foreground">
        {t("about")}
      </h2>
      {detail.responsibilities.length > 0 ? (
        <DetailSection title={t("responsibilities")}>
          <ItemList items={detail.responsibilities} />
        </DetailSection>
      ) : null}
      {detail.requirements.length > 0 ? (
        <DetailSection title={t("requirements")}>
          <ItemList items={detail.requirements} />
        </DetailSection>
      ) : null}
      <div className="flex flex-col gap-4">
        {stated.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {stated.map((fact) => (
              <DetailSection key={fact.title} title={fact.title}>
                {fact.value}
              </DetailSection>
            ))}
          </div>
        ) : null}
        {unstated.length > 0 ? <p className="text-xs text-muted-foreground">{t("notStatedFields", { fields: unstated.join(", ") })}</p> : null}
      </div>
      <div className="flex flex-col gap-3 border-t pt-6">
        <h3 className="text-base font-semibold text-foreground">{t("description")}</h3>
        {detail.description ? (
          <OpportunityDescription description={detail.description} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noDescription")}</p>
        )}
      </div>
    </section>
  )
}

function SourcesCard({ detail }: { detail: OpportunityDetailData }) {
  const t = useTranslations("matching")
  const format = useFormatter()
  const labelOf = useProvenanceLabel()
  const date = (value: Date) => format.dateTime(value, { dateStyle: "medium" })

  return (
    <section aria-labelledby="opportunity-sources-title" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <h2 id="opportunity-sources-title" className="text-sm font-semibold text-foreground">
        {t("detail.sources")}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {detail.provenance.map((source) => (
          <li key={`${source.provider}-${source.sourceUrl}`} className="flex flex-col gap-0.5">
            <a
              href={source.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex w-fit items-center gap-1 rounded-md text-sm text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {labelOf(source, detail.organization)}
              <ExternalLinkIcon className="size-3 text-muted-foreground" aria-hidden />
              <span className="sr-only">{t("provenance.newTab")}</span>
            </a>
            <p className="text-xs text-muted-foreground">
              {t("detail.sourceDates", {
                first: date(source.firstSeenAt),
                last: date(source.lastObservedAt),
              })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function OpportunityDetail({ detail, now }: { detail: OpportunityDetailData; now: Date }) {
  const t = useTranslations("matching")
  const host = websiteHostOf(detail.organizationWebsite)

  const hero = (
    <>
      <Button
        variant="ghost"
        className="h-10 w-fit rounded-md max-lg:-ml-2"
        nativeButton={false}
        render={<Link href={WORKSPACE_ROUTES.opportunities} />}
      >
        <ArrowLeftIcon data-icon="inline-start" aria-hidden />
        {t("detail.back")}
      </Button>
      <article aria-labelledby="opportunity-title" className={`${CARD_CLASS} overflow-hidden`}>
        <div className="flex flex-col gap-5 p-5 sm:gap-6 sm:p-8">
          <header className="flex items-center gap-3 sm:gap-4">
            <OrganizationLogo organization={detail.organization} className="size-12 text-lg sm:size-16 sm:text-xl" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-base font-semibold text-foreground">{detail.organization}</p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {[detail.department, host].filter(Boolean).join(" · ")}
                {detail.department || host ? " · " : null}
                <OpportunityAge card={detail} now={now} />
              </p>
            </div>
          </header>
          <div className="flex flex-col gap-4">
            <h1 id="opportunity-title" className="text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
              {detail.title}
            </h1>
            <OpportunityFacts card={detail} />
            <div className="flex flex-wrap items-center gap-1.5">
              <FreshnessBadge freshness={detail.freshness} />
              <VerificationBadge verification={detail.verification} />
              {detail.changedSinceDismissal ? <ChangedBadge /> : null}
            </div>
            {isOutdatedFreshness(detail.freshness) ? <StaleWarning /> : null}
          </div>
          <div id={APPLY_ANCHOR_ID} className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:gap-4 sm:pt-6">
            <Button
              className="h-11 w-full rounded-md px-5 sm:w-fit"
              nativeButton={false}
              render={<a href={detail.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" />}
            >
              {t("actions.apply")}
              <ExternalLinkIcon data-icon="inline-end" aria-hidden />
            </Button>
            <p className="text-xs text-muted-foreground sm:max-w-56">{t("actions.applyHint")}</p>
          </div>
        </div>
        <div className="border-t bg-muted/30 px-4 pt-3 sm:px-6">
          <OpportunityDetailActions detail={detail} />
        </div>
      </article>
    </>
  )

  return (
    <div className="pb-20 lg:pb-0">
      <OpportunityDetailTabs
        score={detail.match.score}
        hero={hero}
        role={<DescriptionCard detail={detail} />}
        match={
          <>
            <MatchExplanationCard detail={detail} />
            <MatchSignalsCard evaluation={detail.evaluation} />
            <SemanticAnalysisCard evaluation={detail.evaluation} />
            <FitSummaryCard evaluation={detail.evaluation} />
            <SourcesCard detail={detail} />
            <FeedbackHistory feedback={detail.feedback} />
          </>
        }
      />
      <MobileApplyBar targetId={APPLY_ANCHOR_ID} title={detail.title} organization={detail.organization} applicationUrl={detail.applicationUrl} />
    </div>
  )
}
