import "server-only";
import { cache } from "react";
import { isCuratedToolkit, TOOL_BRANDS } from "@/lib/composio/toolkits";
import {
  getPersonaCatalog,
  getMyPersonaStatus,
} from "@/modules/agent-persona/server/queries";
import {
  describeCatalogToolkits,
  isConnectionBrokerConfigured,
} from "@/modules/connections/server/queries";
import {
  getMyAiProcessingStatus,
  getMyConsentStatus,
} from "@/modules/consent/server/queries";
import {
  getDelegationStatus,
  getPolicyStatus,
} from "@/modules/delegation/server/queries";
import { getAgentStatus } from "@/modules/identity/server/agent-commands";
import {
  getCurrentSession,
  getSignedInAccountOrRedirect,
} from "@/modules/identity/server/queries";
import {
  AGREEMENT_DOCUMENT_KIND,
  BASE_NOTICE_DOCUMENT_KIND,
} from "@/modules/onboarding/constants/journey";
import {
  getAutonomyInputs,
} from "@/modules/onboarding/server/queries";
import {
  catalogSlugsOf,
  toToolConnectionsStageView,
} from "@/modules/onboarding/server/tool-connections-stage";
import type {
  AgentDockIdentity,
  OverviewAside,
  OverviewConnections,
  OverviewFeed,
  OverviewProfile,
} from "@/modules/workspace/@types";
import { toOverviewAside } from "@/modules/workspace/server/overview-aside";
import {
  toOverviewFeedEvents,
  type FeedSources,
} from "@/modules/workspace/server/overview-feed";
import { toOverviewProfile } from "@/modules/workspace/server/overview-profile";

async function toolNamesOf(toolkits: readonly string[]) {
  const described = await describeCatalogToolkits(
    toolkits.filter((toolkit) => !isCuratedToolkit(toolkit)),
  );
  return (toolkit: string) =>
    isCuratedToolkit(toolkit)
      ? TOOL_BRANDS[toolkit].name
      : (described[toolkit]?.name ?? toolkit);
}

const loadOverviewSources = cache(async (): Promise<FeedSources | null> => {
  const [account, session] = await Promise.all([
    getSignedInAccountOrRedirect(),
    getCurrentSession(),
  ]);
  if (!session) return null;
  const user = { id: session.user.id, name: session.user.name };
  const [inputs, persona, agent, consents, aiConsent] = await Promise.all([
    getAutonomyInputs(user),
    getMyPersonaStatus(),
    getAgentStatus(user.id),
    getMyConsentStatus(),
    getMyAiProcessingStatus(),
  ]);
  if (!inputs || !persona.ok || !agent.ok || !consents.ok || !aiConsent.ok)
    return null;
  const connected = inputs.sources.connections.tools
    .filter(({ latest }) => latest?.decision === "connected")
    .map(({ tool }) => tool.toolkit);
  const [delegation, policy, toolNameOf] = await Promise.all([
    getDelegationStatus(user.id, inputs.eligible),
    getPolicyStatus(user.id, inputs.context, inputs.eligible),
    toolNamesOf(connected),
  ]);

  return {
    account: {
      name: account.name,
      email: account.email,
      avatarImage: account.image ?? account.generatedAvatar,
      coverImage: account.coverImage,
    },
    profile: inputs.sources.profile,
    objectives: inputs.sources.objectives,
    geography: inputs.sources.geography,
    connections: inputs.sources.connections,
    resumeGate: inputs.sources.resumeGate,
    persona: persona.value,
    personaCatalog: getPersonaCatalog(),
    agent: agent.value,
    delegation: delegation.ok ? delegation.value : null,
    policy: policy.ok ? policy.value : null,
    notice: consents.value.find(
      (status) => status.documentKind === BASE_NOTICE_DOCUMENT_KIND,
    ),
    agreement: consents.value.find(
      (status) => status.documentKind === AGREEMENT_DOCUMENT_KIND,
    ),
    aiConsent: aiConsent.value,
    toolNameOf,
  };
});

export async function getOverviewProfile(): Promise<OverviewProfile | null> {
  const sources = await loadOverviewSources();
  return sources && toOverviewProfile(sources);
}

export async function getOverviewFeed(): Promise<OverviewFeed | null> {
  const sources = await loadOverviewSources();
  return (
    sources && {
      profile: toOverviewProfile(sources),
      events: toOverviewFeedEvents(sources),
    }
  );
}

export async function getOverviewAside(): Promise<OverviewAside | null> {
  const sources = await loadOverviewSources();
  return sources && toOverviewAside(sources);
}

export async function getOverviewConnections(): Promise<OverviewConnections | null> {
  const sources = await loadOverviewSources();
  if (!sources) return null;
  const { connections, persona, personaCatalog } = sources;
  const catalog = await describeCatalogToolkits(catalogSlugsOf(connections));
  const agent = toOverviewProfile(sources).agent;
  return {
    stage: {
      view: toToolConnectionsStageView(connections, catalog),
      available: isConnectionBrokerConfigured(),
    },
    agentName:
      persona.state === "confirmed"
        ? persona.current.displayName
        : personaCatalog.defaults.displayName,
    avatarImage: agent?.avatarImage || null,
    accent: agent?.accent ?? null,
  };
}

export async function getAgentDockIdentity(): Promise<AgentDockIdentity | null> {
  const persona = await getMyPersonaStatus();
  if (!persona.ok) return null;
  const catalog = getPersonaCatalog();
  const choices =
    persona.value.state === "confirmed" ? persona.value.current : catalog.defaults;
  const avatar =
    catalog.avatars.find(({ key }) => key === choices.avatarKey) ??
    catalog.avatars.find(({ key }) => key === catalog.defaults.avatarKey);
  const accent = catalog.accentColors.find(
    ({ key }) => key === choices.accentColorKey,
  );
  return {
    name: choices.displayName,
    avatarImage: avatar?.image ?? "",
    accent: accent ? { light: accent.light, dark: accent.dark } : null,
  };
}
