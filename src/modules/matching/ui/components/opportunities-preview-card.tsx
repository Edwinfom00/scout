import { ArrowRightIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { opportunityHref, WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { Link } from "@/i18n/navigation"
import type { MatchingResult, OpportunitiesPreview } from "@/modules/matching/@types"
import { CARD_CLASS } from "@/modules/matching/constants/feed"
import { relevanceOf } from "@/modules/matching/hooks/opportunity-display"
import { MatchingErrorMessage } from "@/modules/matching/ui/components/matching-error-message"
import { OutcomeBadge } from "@/modules/matching/ui/components/opportunity-badges"
import { OrganizationLogo } from "@/modules/matching/ui/components/organization-logo"

export function OpportunitiesPreviewCard({ preview, now }: { preview: MatchingResult<OpportunitiesPreview>; now: Date }) {
  const t = useTranslations("matching.preview")
  const tMatch = useTranslations("matching.match")
  const format = useFormatter()

  return (
    <section aria-labelledby="overview-opportunities" className={`${CARD_CLASS} flex flex-col gap-3 p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="overview-opportunities" className="text-sm font-semibold text-foreground">
            {t("title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {preview.ok && preview.value.lastRunAt
              ? t("lastRun", { time: format.relativeTime(preview.value.lastRunAt, now) })
              : t("noRun")}
          </p>
        </div>
        {preview.ok && preview.value.total > 0 ? (
          <span className="shrink-0 rounded-md bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
            {t("newCount", { count: preview.value.total })}
          </span>
        ) : null}
      </div>
      {!preview.ok ? (
        <MatchingErrorMessage error={preview.error} />
      ) : preview.value.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {preview.value.items.map((card) => (
            <li key={card.opportunityId}>
              <Link
                href={opportunityHref(card.opportunityId)}
                className="group/item flex items-center gap-3 rounded-md py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <OrganizationLogo organization={card.organization} className="size-10 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground group-hover/item:underline">{card.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{card.organization}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    <span className="sr-only">{tMatch("relevanceLabel", { score: relevanceOf(card.match.score) })}</span>
                    <span aria-hidden>{relevanceOf(card.match.score)}</span>
                  </span>
                  <OutcomeBadge outcome={card.match.outcome} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="outline"
        className="h-10 w-full rounded-md"
        nativeButton={false}
        render={<Link href={WORKSPACE_ROUTES.opportunities} />}
      >
        {t("viewAll")}
        <ArrowRightIcon data-icon="inline-end" aria-hidden />
      </Button>
    </section>
  )
}
