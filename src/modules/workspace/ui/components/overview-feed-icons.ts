import {
  BadgeCheckIcon,
  BotIcon,
  BriefcaseBusinessIcon,
  FileCheckIcon,
  FileSignatureIcon,
  MapPinnedIcon,
  PlugIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  UserRoundCheckIcon,
  type LucideIcon,
} from "lucide-react"
import type { OverviewFeedKind } from "@/modules/workspace/@types"

export const FEED_EVENT_ICONS: Record<OverviewFeedKind, LucideIcon> = {
  agent_activated: BadgeCheckIcon,
  agreement_accepted: FileSignatureIcon,
  policy_approved: ScaleIcon,
  mode_selected: SlidersHorizontalIcon,
  tool_connected: PlugIcon,
  resume_approved: FileCheckIcon,
  geography_confirmed: MapPinnedIcon,
  objectives_confirmed: BriefcaseBusinessIcon,
  profile_confirmed: UserRoundCheckIcon,
  persona_confirmed: BotIcon,
  ai_consent_decided: SparklesIcon,
  notice_acknowledged: ShieldCheckIcon,
}
