# 0012: Agent identity, persona, and experience boundaries

Status: **Accepted**
Date: 2026-12-07

## Context

ADR 0003 made `agent_id` a persistent identity independent of sessions and models. ADR 0008 defined missions, agent sessions, intervention, and SSE projections. ADRs 0005 and 0009 made authority deterministic and central. None defined how the agent presents itself, how users personalize it, how onboarding is experienced end to end, how conversation relates to commands, or how proactivity, presence, notifications, and memory transparency behave.

The M0.10 brief requires Scout to be a persistent, proactive, specialized career agent with a customizable persona independent of the model, an immersive mandatory onboarding, and conversational, proactive, transparent interaction, and states that personality must never influence permissions or bypass policies.

M0.10 is a documentation milestone. This record authorizes no application code, dependency, provider account, notification provider, tile source, schema, job, or infrastructure.

## Decision

- Separate three layers: agent identity (Identity), persona (new PAR **Agent Persona** module), and model binding (configuration). Persona is versioned presentation and cannot change identity, memory, authority, or model.
- Restrict persona to closed catalogs: avatar, accent palette, versioned personality presets, supported languages, and introduction templates. Reject free-text personality instructions. Treat persona text as data.
- Exclude persona from every deterministic decision service. Personality may change only the phrasing of Scout's own messages to the user; required disclosures are structured and personality-proof.
- Generate introductions from versioned templates and live capability facts; never claim a disabled capability.
- Define the onboarding journey as eleven owner-committed stages (0–10), adding **AI processing consent** as a distinct consent record kind and **persona confirmation** as readiness gates. Keep policy approval and agreement acceptance as separate gates.
- Permit a generated CV as a valid CV version only when every claim links to verified or confirmed profile facts and the user approves the rendered hash.
- Use the MapLibre globe as presentation only, with a non-map equivalent that produces the same validated target.
- Play the activation sequence only after the readiness transition commits; activation starts no external action.
- Add a PAR **Conversation** module owning agent sessions, turns, context anchors, conversation-originated command proposals, a closed intent registry, and the presence projection. Conversation writes need an explicit interface control bound to proposal ID and hash; free text never approves; conversation never elevates.
- Build continuity from canonical memory, committed projections, and Context Manifests, not transcript replay.
- Deliver proactivity through existing missions as in-app recommendations with reason codes, evidence, and deduplication. Frequency and channel configuration fail closed.
- Add a PAR **Notifications** module with classes, non-mutable control and pending intervention notices, in-app delivery over SSE, and other channels **Open**.
- Derive avatar presence deterministically from committed state with a fixed priority; never optimistic.

## Consequences

- The module map gains Agent Persona, Conversation, and Notifications; Onboarding and Consent expand. SSE gains `presence` and `notifications` topics.
- Metamorphic tests across personas become a release gate for authority, ranking, and scheduling decisions.
- Onboarding activation remains blocked by the unreviewed agreement, and in practice by private storage and private inference blockers from ADR 0011.
- The globe needs an accepted tile source before it can ship; the list path keeps onboarding completable.
- Users who are away cannot be reached until an out-of-app channel is accepted; interventions wait and never auto-approve.
- Changing the model provider later does not require persona migration; preset evaluation re-runs instead.

## Alternatives considered

- Let users write free-text personality prompts: rejected because it is an injection path and can erode required disclosures.
- Store persona as memory: rejected because memory must never represent authority or configuration, and persona must not influence ranking.
- Treat a model or conversation thread as the persona: rejected because model changes must not change the agent users know.
- Accept chat affirmations as approvals: rejected because a model interpretation cannot bind an exact payload hash.
- Notify users by sending from their connected mailbox: rejected because it changes the purpose of an identity-bound connection and requires no consent the user gave.
- Play activation optimistically for responsiveness: rejected because presentation would precede readiness truth.
- Make the globe the only geography input: rejected for accessibility and because the tile source is unresolved.

## Verification

Contracts are in the [agent identity and experience specification](../agent-experience/README.md). Implementation evidence is defined in [M0.10 acceptance criteria](../agent-experience/acceptance-criteria.md) and ARC-220 through ARC-229. MapLibre globe availability was verified on 2026-12-07 from the MapLibre roadmap and the GL JS v5.0.0 release notes. No runtime, dependency, or provider is initialized.
