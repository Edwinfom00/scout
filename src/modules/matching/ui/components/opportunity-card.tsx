"use client"

import { TriangleAlertIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { opportunityHref } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import type { OpportunityCard as OpportunityCardData } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { ageReferenceOf, isOutdatedFreshness } from "@/modules/matching/hooks/opportunity-display"
import { useOpportunityFeedback } from "@/modules/matching/hooks/use-opportunity-feedback"
import { ExpandableText } from "@/modules/matching/ui/components/expandable-text"
import {
  OpportunityActionBar,
  OpportunityFeedbackStatus,
  OpportunityHeaderActions,
} from "@/modules/matching/ui/components/opportunity-actions"
import {
  ChangedBadge,
  FreshnessBadge,
  NewBadge,
  VerificationBadge,
} from "@/modules/matching/ui/components/opportunity-badges"
import { OpportunityFacts } from "@/modules/matching/ui/components/opportunity-facts"
import { OpportunityMatchStrip } from "@/modules/matching/ui/components/opportunity-match-strip"
import { OpportunityProvenance } from "@/modules/matching/ui/components/opportunity-provenance"
import { OrganizationLogo } from "@/modules/matching/ui/components/organization-logo"

type OpportunityCardProps = {
  card: OpportunityCardData
  now: Date
  trackRef?: (element: HTMLElement | null) => void | (() => void)
}

export function OpportunityAge({ card, now }: { card: Pick<OpportunityCardData, "publishedAt" | "firstSeenAt">; now: Date }) {
  const t = useTranslations("matching.card")
  const format = useFormatter()
  const age = ageReferenceOf(card)
  return (
    <time dateTime={age.at.toISOString()} title={format.dateTime(age.at, { dateStyle: "long" })}>
      {t(`age.${age.basis}`, { age: format.relativeTime(age.at, now) })}
    </time>
  )
}

export function StaleWarning() {
  const t = useTranslations("matching.card")
  return (
    <p className="flex items-start gap-2 rounded-md bg-orange-500/10 px-3 py-2 text-xs text-orange-900 dark:text-orange-200">
      <TriangleAlertIcon className="mt-px size-3.5 shrink-0" aria-hidden />
      {t("staleWarning")}
    </p>
  )
}

export function OpportunityCard({ card, now, trackRef }: OpportunityCardProps) {
  const t = useTranslations("matching.card")
  const feedback = useOpportunityFeedback({ opportunityId: card.opportunityId, state: card.state })
  const headingId = `opportunity-${card.opportunityId}`
  const subtitle = [card.department, card.places[0]].filter(Boolean).join(" · ")

  return (
    <article
      ref={card.isNew ? trackRef : undefined}
      data-opportunity-id={card.opportunityId}
      aria-labelledby={headingId}
      className={`${CARD_CLASS} flex flex-col`}
    >
      <header className="flex items-start gap-3 py-3 pr-2 pl-4">
        <OrganizationLogo organization={card.organization} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <p className="truncate text-sm font-semibold text-foreground">{card.organization}</p>
            {card.isNew ? <NewBadge /> : null}
          </div>
          {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
          <p className="text-xs text-muted-foreground">
            <OpportunityAge card={card} now={now} />
          </p>
        </div>
        <OpportunityHeaderActions feedback={feedback} title={card.title} />
      </header>
      <div className="flex flex-col gap-3 px-4 pb-3">
        {card.changedSinceDismissal ? (
          <div>
            <ChangedBadge />
          </div>
        ) : null}
        <h3 id={headingId} className="text-base leading-snug font-semibold text-foreground">
          <Link
            href={opportunityHref(card.opportunityId)}
            className="rounded-md outline-none hover:text-brand hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {card.title}
          </Link>
        </h3>
        <OpportunityFacts card={card} />
        {card.excerpt ? (
          <ExpandableText text={card.excerpt} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noExcerpt")}</p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <FreshnessBadge freshness={card.freshness} />
          <VerificationBadge verification={card.verification} />
        </div>
        {isOutdatedFreshness(card.freshness) ? <StaleWarning /> : null}
        <OpportunityMatchStrip match={card.match} />
        <OpportunityProvenance card={card} />
        <OpportunityFeedbackStatus feedback={feedback} />
      </div>
      <div className="px-2">
        <OpportunityActionBar feedback={feedback} title={card.title} />
      </div>
    </article>
  )
}
