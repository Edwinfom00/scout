# Agent identity and experience

Status: **Established for M0.10 documentation contracts**, except items explicitly marked **Proposed** or **Open**.

M0.10 defines who the user's agent is and how the user experiences it: a customizable persona independent of the model, a mandatory onboarding journey ending in activation, conversation with contextual continuity, proactive recommendations, realtime presence, memory transparency, notifications, and human intervention. It refines [agent runtime](../agent-runtime.md), [persistent intelligence](../intelligence/README.md), [trust and security](../trust-security/README.md), [economics](../economics/README.md), and [integrations](../integrations/README.md). It authorizes documentation and [ADR 0012](../decisions/0012-agent-identity-persona-and-experience.md) only. It does not authorize application code, dependencies, provider accounts, notification providers, tile sources, schemas, jobs, deployments, or infrastructure.

## Map

| Document | Source of truth for |
|---|---|
| [Agent identity and persona](identity-and-persona.md) | Specialized-agent definition, identity layers, persona contract and validation, personality limits, introduction, persona lifecycle |
| [Onboarding journey](onboarding-journey.md) | Stage order, AI consent, generated CV, MapLibre globe, autonomy boundaries, activation, resumption |
| [Conversation, continuity, proactivity, and notifications](conversation-and-proactivity.md) | Conversation as interface, intent registry, continuity, proactive recommendations, notification classes and channels |
| [Presence, memory transparency, and human intervention](presence-transparency-and-intervention.md) | Avatar presence states, memory view, intervention experience |
| [M0.10 acceptance criteria](acceptance-criteria.md) | Verifiable evidence required before implementation and release |

## Experience invariants

1. **Persona is presentation.** Name, avatar, color, personality, language, and introduction never change identity, memory, authority, model, or any decision.
2. **Personality never touches permissions.** No policy, readiness, budget, ranking, notification-scheduling, or escalation decision has a persona input.
3. **Mandatory content is personality-proof.** Warnings, unknowns, concerns, costs, and approval disclosures are structured and always shown.
4. **Conversation is an interface, not an authority.** Writes need an explicit bound control; free text never approves; conversation never elevates.
5. **Continuity comes from durable state.** Memory, projections, and manifests, not transcript replay.
6. **Proactive means in-app first.** Proactivity produces recommendations and notifications through missions; external effects still need mode and approval.
7. **Presence is truthful.** The avatar reflects committed state only, deterministically.
8. **Stop is always one action away.** It works without a model and wins over everything else.
9. **Activation follows readiness.** The cinematic sequence plays after the server commits `ready`, never before.
10. **Accessible equivalents.** Globe, motion, and avatar have non-visual and reduced-motion equivalents with identical outcomes.

## Module ownership added by M0.10

- **Agent Persona (PAR, new):** persona versions, catalogs references, lifecycle. No dependency on control-plane modules.
- **Conversation (PAR, new):** agent sessions, conversation turns, context anchors, conversation-originated command proposals, closed intent registry, presence projection.
- **Matching (PAR, expanded):** owns proactive `Recommendation` records (assigned in the M0 audit).
- **Notifications (PAR, new):** notification records, inbox state, per-class preferences, channel delivery ports (in-app established; others **Open**).
- **Onboarding (PAR, expanded):** journey version, stage progress, invalidation; readiness composition adds AI processing consent and persona.
- **Consent (PAR control, expanded):** adds the AI processing consent record kind.

See [domain modules](../domain-modules.md#m010-agent-experience-ownership).

## Status

- **Confirmed (M0.10 brief):** persistent, proactive, specialized agent; customizable name, avatar, accent color, personality, language, introduction, and lifecycle independent of the model; mandatory onboarding including AI consent, personalization, professional knowledge, validated CV generation, interactive MapLibre globe, career objectives, tool connections, autonomy boundaries, and cinematic activation; conversation, continuity, proactive recommendations, realtime avatar states, memory transparency, notifications, and human intervention; personality never influences permissions or bypasses policies.
- **Established:** the contracts, rules, and invariants in this area.
- **Proposed:** non-photorealistic avatar style; initial preset set; activation sequence content; activation requires granted AI processing consent; inference-free generated-CV rendering; out-of-app notification content rules; no special-category inference.
- **Open:** supported languages and default; name length; contrast target; uploaded avatars; intent registry contents; out-of-app notification channels and providers; frequency caps, quiet hours, digests; intervention expiry and reminders; transcript and persona-history retention; AI-assistance disclosure to recipients; whether declining AI consent can still reach activation.
