import type { DelegationStatus } from "@/modules/delegation/@types";
import type { GeographyStatus } from "@/modules/geography/@types";
import type {
  PersonaCatalog,
  PersonaStatus,
} from "@/modules/agent-persona/@types";
import type { AgentStatus } from "@/modules/identity/@types";
import type { ProfileStatus } from "@/modules/professional-profile/@types";
import type { CareerObjectivesStatus } from "@/modules/targeting/@types";
import type {
  OverviewAgent,
  OverviewProfile,
  OverviewSearchFocus,
} from "@/modules/workspace/@types";

const PRIORITY_ORDER = ["primary", "preferred", "acceptable"] as const;

type Prioritized = { priority: (typeof PRIORITY_ORDER)[number] };

export function byPriority<T extends Prioritized>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority),
  );
}

function presentText(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function initialsOf(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 0
      ? words.slice(0, 2).map((word) => word[0])
      : [email[0] ?? "?"];
  return letters.join("").toUpperCase();
}

export type OverviewSources = {
  account: { name: string; email: string; avatarImage: string; coverImage: string | null };
  profile: ProfileStatus;
  objectives: CareerObjectivesStatus;
  geography: GeographyStatus;
  persona: PersonaStatus;
  personaCatalog: PersonaCatalog;
  agent: AgentStatus;
  delegation: DelegationStatus | null;
};

function currentRoleOf(profile: ProfileStatus) {
  if (profile.state !== "confirmed") return null;
  const experiences = profile.current.facts.experiences;
  return experiences.find((experience) => experience.current) ?? null;
}

function searchFocusOf({
  profile,
  objectives,
  geography,
}: OverviewSources): OverviewSearchFocus {
  return {
    roles: byPriority(objectives.current?.objectives.roles ?? []).map(
      (role) => role.title,
    ),
    places: byPriority(geography.current?.target.includes ?? []).map(
      (location) => location.place.name,
    ),
    arrangements: geography.current?.target.workArrangements ?? [],
    skillCount:
      profile.state === "confirmed" ? profile.current.facts.skills.length : 0,
  };
}

function agentOf({
  persona,
  personaCatalog,
  agent,
  delegation,
}: OverviewSources): OverviewAgent | null {
  if (persona.state !== "confirmed" || agent.state === "not_provisioned")
    return null;
  const current = persona.current;
  const avatar =
    personaCatalog.avatars.find(
      (candidate) => candidate.key === current.avatarKey,
    ) ??
    personaCatalog.avatars.find(
      (candidate) => candidate.key === personaCatalog.defaults.avatarKey,
    );
  const accent = personaCatalog.accentColors.find(
    (candidate) => candidate.key === current.accentColorKey,
  );
  return {
    name: current.displayName,
    avatarImage: avatar?.image ?? "",
    accent: accent ? { light: accent.light, dark: accent.dark } : null,
    state: agent.state,
    mode: delegation?.mode?.mode ?? null,
  };
}

export function toOverviewProfile(sources: OverviewSources): OverviewProfile {
  const { account, profile } = sources;
  const role = currentRoleOf(profile);
  return {
    name: account.name,
    avatarImage: account.avatarImage,
    coverImage: account.coverImage,
    initials: initialsOf(account.name, account.email),
    headline:
      profile.state === "confirmed"
        ? presentText(profile.current.facts.headline)
        : null,
    currentRole: role
      ? { title: role.title, organization: role.organization }
      : null,
    location: presentText(role?.location),
    focus: searchFocusOf(sources),
    agent: agentOf(sources),
  };
}
