import { useFormatter, useTranslations } from "next-intl"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { OverviewFeedEvent, OverviewProfile } from "@/modules/workspace/@types"
import { AGENT_AUTHORED_EVENTS } from "@/modules/workspace/constants/overview"
import { FEED_EVENT_ICONS } from "@/modules/workspace/ui/components/overview-feed-icons"

const VISIBLE_TAGS = 4

type OverviewFeedItemProps = {
  event: OverviewFeedEvent
  profile: OverviewProfile
  now: Date
}

function useEventText(event: OverviewFeedEvent) {
  const t = useTranslations("workspace.overview.feed.events")
  const tSidebar = useTranslations("workspace.overview.sidebar")

  switch (event.kind) {
    case "agent_activated":
    case "persona_confirmed":
      return t(event.kind, { agent: event.agentName })
    case "agreement_accepted":
    case "notice_acknowledged":
      return t(event.kind, { version: event.version })
    case "policy_approved":
      return t(event.kind, { version: event.version })
    case "mode_selected":
      return t(event.kind, { mode: tSidebar(`modes.${event.mode}`) })
    case "tool_connected":
      return t(event.kind, { tool: event.toolName })
    case "geography_confirmed":
      return t(event.kind, { count: event.places.length })
    case "objectives_confirmed":
      return t(event.kind, { count: event.roles.length })
    case "profile_confirmed":
      return t(event.kind, { version: event.version, experiences: event.experienceCount, skills: event.skillCount })
    case "ai_consent_decided":
      return t(`ai_consent_${event.decision}`)
    case "resume_approved":
      return t(event.kind)
  }
}

function tagsOf(event: OverviewFeedEvent) {
  if (event.kind === "geography_confirmed") return event.places
  if (event.kind === "objectives_confirmed") return event.roles
  return []
}

function isAgentAuthored(event: OverviewFeedEvent) {
  return (AGENT_AUTHORED_EVENTS as readonly string[]).includes(event.kind)
}

export function OverviewFeedItem({ event, profile, now }: OverviewFeedItemProps) {
  const t = useTranslations("workspace.overview.feed")
  const format = useFormatter()
  const text = useEventText(event)
  const Icon = FEED_EVENT_ICONS[event.kind]
  const agentAuthor = isAgentAuthored(event) ? profile.agent : null
  const author = agentAuthor
    ? { name: agentAuthor.name, image: agentAuthor.avatarImage, fallback: agentAuthor.name.slice(0, 1) }
    : { name: t("you"), image: profile.avatarImage, fallback: profile.initials }
  const tags = tagsOf(event)
  const hiddenTags = Math.max(tags.length - VISIBLE_TAGS, 0)

  return (
    <article className="rounded-md bg-card p-4 ring-1 ring-foreground/10">
      <header className="flex items-center gap-3">
        <Avatar className="size-10 bg-muted">
          <AvatarImage src={author.image} alt="" className="size-full object-cover" />
          <AvatarFallback className="bg-brand/15 text-sm font-medium text-foreground">{author.fallback}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{author.name}</p>
          <p className="text-xs text-muted-foreground">
            <time dateTime={event.at.toISOString()} title={format.dateTime(event.at, { dateStyle: "long", timeStyle: "short" })}>
              {format.relativeTime(event.at, now)}
            </time>
          </p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand" aria-hidden>
          <Icon className="size-4" />
        </span>
      </header>
      <p className="mt-3 text-sm text-foreground">{text}</p>
      {tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {tags.slice(0, VISIBLE_TAGS).map((tag) => (
            <li key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
              {tag}
            </li>
          ))}
          {hiddenTags > 0 ? (
            <li className="rounded-md px-1 py-0.5 text-xs font-medium text-brand">
              {t("moreTags", { count: hiddenTags })}
            </li>
          ) : null}
        </ul>
      ) : null}
    </article>
  )
}
