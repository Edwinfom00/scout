import "server-only";
import {
  getPersonaCatalog,
  getMyPersonaStatus,
} from "@/modules/agent-persona/server/queries";
import { getDelegationStatus } from "@/modules/delegation/server/queries";
import { getAgentStatus } from "@/modules/identity/server/agent-commands";
import {
  getCurrentSession,
  getSignedInAccountOrRedirect,
} from "@/modules/identity/server/queries";
import { getAutonomyInputs } from "@/modules/onboarding/server/queries";
import type { OverviewProfile } from "@/modules/workspace/@types";
import { toOverviewProfile } from "@/modules/workspace/server/overview-profile";

export async function getOverviewProfile(): Promise<OverviewProfile | null> {
  const [account, session] = await Promise.all([
    getSignedInAccountOrRedirect(),
    getCurrentSession(),
  ]);
  if (!session) return null;
  const user = { id: session.user.id, name: session.user.name };
  const [inputs, persona, agent] = await Promise.all([
    getAutonomyInputs(user),
    getMyPersonaStatus(),
    getAgentStatus(user.id),
  ]);
  if (!inputs || !persona.ok || !agent.ok) return null;
  const delegation = await getDelegationStatus(user.id, inputs.eligible);

  return toOverviewProfile({
    account: {
      name: account.name,
      email: account.email,
      avatarImage: account.image ?? account.generatedAvatar,
    },
    profile: inputs.sources.profile,
    objectives: inputs.sources.objectives,
    geography: inputs.sources.geography,
    persona: persona.value,
    personaCatalog: getPersonaCatalog(),
    agent: agent.value,
    delegation: delegation.ok ? delegation.value : null,
  });
}
