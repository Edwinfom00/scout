import { ExternalLinkIcon, LayersIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import type { OpportunityCard } from "@/modules/matching/@types"
import { provenanceMessageOf } from "@/modules/matching/hooks/opportunity-display"

export function useProvenanceLabel() {
  const t = useTranslations("matching.provenance")
  return (source: OpportunityCard["provenance"][number], organization: string) => {
    const message = provenanceMessageOf(source, organization)
    return t(`labels.${message.key}`, { provider: message.provider, organization: message.organization })
  }
}

export function OpportunityProvenance({ card }: { card: OpportunityCard }) {
  const t = useTranslations("matching.provenance")
  const labelOf = useProvenanceLabel()

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span className="font-medium text-muted-foreground">{t("seenOn")}</span>
      <ul className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {card.provenance.map((source) => {
          const label = labelOf(source, card.organization)
          return (
            <li key={`${source.provider}-${source.sourceUrl}`} className="min-w-0">
              <a
                href={source.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 rounded-md text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="truncate">{label}</span>
                <ExternalLinkIcon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">{t("newTab")}</span>
              </a>
            </li>
          )
        })}
      </ul>
      {card.provenance.length > 1 ? (
        <Badge variant="outline" className="h-5 rounded-md">
          <LayersIcon data-icon="inline-start" aria-hidden />
          {t("sightings", { count: card.provenance.length })}
        </Badge>
      ) : null}
    </div>
  )
}
