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
import { OpportunityDetailActions } from "@/modules/matching/ui/components/opportunity-detail-actions"
import { OpportunityFacts } from "@/modules/matching/ui/components/opportunity-facts"
import {
  FitSummaryCard,
  MatchExplanationCard,
  MatchSignalsCard,
  SemanticAnalysisCard,
} from "@/modules/matching/ui/components/opportunity-match-explanation"
import { useProvenanceLabel } from "@/modules/matching/ui/components/opportunity-provenance"
import { OrganizationLogo } from "@/modules/matching/ui/components/organization-logo"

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

function ChipList({ items, empty }: { items: readonly string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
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
  const notStated = t("notStated")
  return (
    <section aria-labelledby="opportunity-description-title" className={`${CARD_CLASS} flex flex-col gap-5 p-5 sm:p-6`}>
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
      <div className="grid gap-4 sm:grid-cols-2">
        <DetailSection title={t("requiredSkills")}>
          <ChipList items={detail.requiredSkills} empty={notStated} />
        </DetailSection>
        <DetailSection title={t("preferredSkills")}>
          <ChipList items={detail.preferredSkills} empty={notStated} />
        </DetailSection>
        <DetailSection title={t("languages")}>
          <ChipList items={detail.languages} empty={notStated} />
        </DetailSection>
        <DetailSection title={t("education")}>
          <p className={detail.education ? "text-sm text-foreground" : "text-sm text-muted-foreground"}>{detail.education ?? notStated}</p>
        </DetailSection>
        <DetailSection title={t("sponsorship")}>
          <p className="text-sm text-foreground">{t(`sponsorshipValues.${detail.sponsorship as "unknown"}`)}</p>
        </DetailSection>
      </div>
      <DetailSection title={t("description")}>
        {detail.description ? (
          <p className="text-sm whitespace-pre-line text-foreground">{detail.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noDescription")}</p>
        )}
      </DetailSection>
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
              {t("detail.sourceDates", { first: date(source.firstSeenAt), last: date(source.lastObservedAt) })}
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

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="flex min-w-0 flex-col gap-2">
        <Button
          variant="ghost"
          className="h-10 w-fit rounded-md"
          nativeButton={false}
          render={<Link href={WORKSPACE_ROUTES.opportunities} />}
        >
          <ArrowLeftIcon data-icon="inline-start" aria-hidden />
          {t("detail.back")}
        </Button>
        <article aria-labelledby="opportunity-title" className={`${CARD_CLASS} flex flex-col gap-4 p-5 sm:p-6`}>
          <header className="flex items-start gap-3">
            <OrganizationLogo organization={detail.organization} className="size-14 text-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{detail.organization}</p>
              <p className="text-xs text-muted-foreground">
                {[detail.department, host].filter(Boolean).join(" · ")}
                {detail.department || host ? " · " : null}
                <OpportunityAge card={detail} now={now} />
              </p>
            </div>
          </header>
          <h1 id="opportunity-title" className="text-2xl leading-tight font-semibold text-foreground">
            {detail.title}
          </h1>
          <OpportunityFacts card={detail} />
          <div className="flex flex-wrap items-center gap-1.5">
            <FreshnessBadge freshness={detail.freshness} />
            <VerificationBadge verification={detail.verification} />
            {detail.changedSinceDismissal ? <ChangedBadge /> : null}
          </div>
          {isOutdatedFreshness(detail.freshness) ? <StaleWarning /> : null}
          <div className="flex flex-col gap-1.5">
            <Button
              className="h-10 w-full rounded-md sm:w-fit"
              nativeButton={false}
              render={<a href={detail.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" />}
            >
              {t("actions.apply")}
              <ExternalLinkIcon data-icon="inline-end" aria-hidden />
            </Button>
            <p className="text-xs text-muted-foreground">{t("actions.applyHint")}</p>
          </div>
          <OpportunityDetailActions detail={detail} />
        </article>
        <DescriptionCard detail={detail} />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <MatchExplanationCard detail={detail} />
        <MatchSignalsCard evaluation={detail.evaluation} />
        <SemanticAnalysisCard evaluation={detail.evaluation} />
        <FitSummaryCard evaluation={detail.evaluation} />
        <SourcesCard detail={detail} />
        <FeedbackHistory feedback={detail.feedback} />
      </div>
    </div>
  )
}
