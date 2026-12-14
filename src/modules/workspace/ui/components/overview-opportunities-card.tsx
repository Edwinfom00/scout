import { BriefcaseBusinessIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import type { OverviewAgent } from "@/modules/workspace/@types"

export function OverviewOpportunitiesCard({ agent }: { agent: OverviewAgent | null }) {
  const t = useTranslations("workspace.overview.feed")

  return (
    <section aria-labelledby="overview-opportunities" className="rounded-md bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-center gap-3">
        {agent ? (
          <Avatar className="size-10 bg-muted">
            <AvatarImage src={agent.avatarImage} alt="" />
          </Avatar>
        ) : (
          <span className="flex size-10 items-center justify-center rounded-full bg-brand/10 text-brand" aria-hidden>
            <BriefcaseBusinessIcon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 id="overview-opportunities" className="text-sm font-semibold text-foreground">
            {t("opportunitiesTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {agent ? t("opportunitiesPendingAgent", { agent: agent.name }) : t("opportunitiesPending")}
          </p>
        </div>
      </div>
    </section>
  )
}
