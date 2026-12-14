import type {
  LegalConsentStatus,
  AiProcessingConsentStatus,
} from "@/modules/consent/@types";
import type { PolicyStatus } from "@/modules/delegation/@types";
import type { ToolConnectionsStatus } from "@/modules/connections/@types";
import type { ResumeGate } from "@/modules/resume/@types";
import type { OverviewFeedEvent } from "@/modules/workspace/@types";
import {
  byPriority,
  type OverviewSources,
} from "@/modules/workspace/server/overview-profile";

export type FeedSources = OverviewSources & {
  notice: LegalConsentStatus | undefined;
  agreement: LegalConsentStatus | undefined;
  aiConsent: AiProcessingConsentStatus;
  policy: PolicyStatus | null;
  connections: ToolConnectionsStatus;
  resumeGate: ResumeGate;
  toolNameOf: (toolkit: string) => string;
};

type MaybeEvent = OverviewFeedEvent | null;

function agentEvents({ agent, persona }: FeedSources): MaybeEvent[] {
  const agentName =
    persona.state === "confirmed" ? persona.current.displayName : null;
  return [
    agent.state !== "not_provisioned" && agent.activation && agentName
      ? { kind: "agent_activated", at: agent.activation.createdAt, agentName }
      : null,
    persona.state === "confirmed"
      ? {
          kind: "persona_confirmed",
          at: persona.current.createdAt,
          agentName: persona.current.displayName,
        }
      : null,
  ];
}

function consentEvents({
  notice,
  agreement,
  aiConsent,
}: FeedSources): MaybeEvent[] {
  return [
    agreement?.acceptance
      ? {
          kind: "agreement_accepted",
          at: agreement.acceptance.acceptedAt,
          version: agreement.acceptance.documentVersion,
        }
      : null,
    notice?.acceptance
      ? {
          kind: "notice_acknowledged",
          at: notice.acceptance.acceptedAt,
          version: notice.acceptance.documentVersion,
        }
      : null,
    aiConsent.decision
      ? {
          kind: "ai_consent_decided",
          at: aiConsent.decision.decidedAt,
          decision: aiConsent.decision.decision,
        }
      : null,
  ];
}

function delegationEvents({ delegation, policy }: FeedSources): MaybeEvent[] {
  return [
    delegation?.mode
      ? {
          kind: "mode_selected",
          at: delegation.mode.createdAt,
          mode: delegation.mode.mode,
        }
      : null,
    policy?.approval
      ? {
          kind: "policy_approved",
          at: policy.approval.createdAt,
          version: policy.approval.policyVersion,
        }
      : null,
  ];
}

function connectionEvents({
  connections,
  toolNameOf,
}: FeedSources): MaybeEvent[] {
  return connections.tools.map(({ tool, latest }) =>
    latest?.decision === "connected"
      ? {
          kind: "tool_connected",
          at: latest.createdAt,
          toolName: toolNameOf(tool.toolkit),
        }
      : null,
  );
}

function recordEvents({
  profile,
  objectives,
  geography,
  resumeGate,
}: FeedSources): MaybeEvent[] {
  return [
    resumeGate.approval
      ? { kind: "resume_approved", at: resumeGate.approval.approvedAt }
      : null,
    geography.current
      ? {
          kind: "geography_confirmed",
          at: geography.current.createdAt,
          places: byPriority(geography.current.target.includes).map(
            (location) => location.place.name,
          ),
        }
      : null,
    objectives.current
      ? {
          kind: "objectives_confirmed",
          at: objectives.current.createdAt,
          roles: byPriority(objectives.current.objectives.roles).map(
            (role) => role.title,
          ),
        }
      : null,
    profile.state === "confirmed"
      ? {
          kind: "profile_confirmed",
          at: profile.current.createdAt,
          version: profile.current.version,
          experienceCount: profile.current.facts.experiences.length,
          skillCount: profile.current.facts.skills.length,
        }
      : null,
  ];
}

export function toOverviewFeedEvents(
  sources: FeedSources,
): OverviewFeedEvent[] {
  return [
    ...agentEvents(sources),
    ...consentEvents(sources),
    ...delegationEvents(sources),
    ...connectionEvents(sources),
    ...recordEvents(sources),
  ]
    .filter((event): event is OverviewFeedEvent => event !== null)
    .sort((a, b) => b.at.getTime() - a.at.getTime());
}
