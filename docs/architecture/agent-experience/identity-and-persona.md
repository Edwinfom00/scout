# Agent identity and persona

Status: **Established for M0.10 documentation contracts**, except items marked **Proposed** or **Open**.

## 1. What Scout is

**Confirmed (M0.10 brief):** Scout is one persistent, proactive, specialized career agent per user. It is not a general-purpose assistant.

| Property | Meaning | Enforced by |
|---|---|---|
| Persistent | One `agent_id` per tenant survives sessions, devices, model changes, skill versions, and persona edits | [ADR 0003](../decisions/0003-persistent-agent-identity-and-tenant-isolation.md), ARC-010 |
| Proactive | Scout starts bounded work and surfaces recommendations without being asked, through missions and notifications | [Agent runtime](../agent-runtime.md), [conversation and proactivity](conversation-and-proactivity.md) |
| Specialized | Scout acts only inside a closed career domain: profile and CVs, targets and geography, opportunities, applications and communications, connected career tools, and its own policy, memory, and activity | Closed intent registry (section 6) |
| Bounded | Every effect passes the central policy decision; nothing about the persona changes that | [Policy and approval](../trust-security/policy-and-approval.md) |

## 2. Identity layers

The agent has three layers with separate owners and lifecycles. Only the first is identity.

| Layer | Owner | Content | Changes when |
|---|---|---|---|
| Agent identity | Identity | `agent_id`, tenant binding, agent lifecycle state | Never re-keyed; lifecycle only |
| Persona | Agent Persona (new, PAR) | Display name, avatar, accent color, personality preset, conversation language, introduction | The user edits it; each edit is a new immutable version |
| Model binding | Configuration and Tool Registry | Model provider, model identifier, prompt versions | Operator configuration; invisible to persona |

Persona is presentation. It is never identity, memory, authority, or a model selection. Changing the model does not change the persona, and changing the persona does not change the model, `agent_id`, missions, memory, policy, or consent.

## 3. Persona contract

```text
AgentPersonaVersion {
  tenantId
  agentId
  version
  displayName
  avatar: { avatarKey, variant }
  accentColorKey
  personalityPresetKey
  personalityPresetVersion
  conversationLanguage
  introductionTemplateKey
  introductionTemplateVersion
  state: draft | active | superseded | deleted
  createdBy: user | system_default
  createdAt
}
```

| Field | Rule | Status |
|---|---|---|
| `displayName` | 1 to a configured maximum of characters; Unicode letters, digits, space, hyphen, apostrophe; normalized and confusable-checked; reserved terms (for example "Scout Support", "Admin", "System", "Operator") rejected; default `Scout`. The name is user data, rendered as text, never inserted as an instruction | Established; maximum length **Open** |
| `avatar` | Selected from a closed, Scout-released avatar catalog. Every avatar supports every presence state in [presence and transparency](presence-transparency-and-intervention.md) | Established |
| Avatar style | Non-photorealistic, not a depiction of a real person | **Proposed** |
| User-uploaded or model-generated avatars | Not offered: uploads depend on private storage (blocked, ADR 0011) and need moderation | **Open** |
| `accentColorKey` | Selected from a closed palette whose every entry meets the accepted contrast target in every theme. Semantic colors for danger, warning, and success are reserved and cannot be chosen | Established; contrast target **Open** (accessibility targets are open in M0.1) |
| `personalityPresetKey` | Selected from a closed set of versioned presets (section 4). Free-text personality instructions are not accepted | Established |
| Initial preset set | Examples: `direct`, `warm`, `analytical` | **Proposed** |
| `conversationLanguage` | One language from the accepted supported set. Until a set is accepted, only the product default is offered | Established; set and default **Open** (English is **Proposed**) |
| `introductionTemplateKey` | Versioned Scout-authored template with persona variables (section 5) | Established |

Validation runs server-side in the Agent Persona module. A rejected field returns a stable error code; nothing is silently rewritten.

## 4. Personality

A personality preset is a versioned style specification:

```text
PersonalityPreset {
  presetKey
  version
  formality: low | medium | high
  verbosity: brief | balanced | detailed
  encouragement: low | medium | high
  styleGuideReference
  evaluationReference
}
```

Personality may change only how Scout phrases its own messages to the user: tone, sentence length, greeting style, and the order of non-mandatory supporting detail.

Personality must never change:

- authority, mode, policy, consent, budget, escalation, or any policy-decision input or outcome;
- facts, evidence, provenance, unknowns, concerns, or warnings shown to the user;
- ranking, scoring, filtering, thresholds, freshness rules, or recommendation selection;
- frequency, timing, or urgency of proactive recommendations and notifications;
- content of external communications sent for the user, which follow the user's own voice, approved templates, and the delegation policy's communication rules;
- which model, tools, or skills are used.

Mandatory content is personality-proof. A `brief` preset still shows every required warning, unknown, cost or time effect, and approval disclosure. Required disclosures are structured fields rendered by the interface, not prose a style can drop.

Enforcement:

1. `PolicyDecision` and every deterministic decision service have no persona input. The Agent Persona module has no dependency path to Delegation, Consent, Budget and Cost, Execution authority, Matching, or Notifications scheduling.
2. The Context Compiler adds the active persona as a low-priority, bounded style block after all policy, safety, and evidence blocks. It cannot displace mandatory evidence (ARC-085).
3. Model output is validated against the same schemas regardless of persona. Style is not a validation input.
4. Each preset version is evaluated before release for factual parity and required-disclosure retention against the default preset.

## 5. Introduction

Scout introduces itself when the persona is first confirmed in onboarding, after activation, and on request. The introduction is a versioned Scout template filled with persona variables and live capability facts.

The introduction must state:

1. that Scout is an AI agent, not a person;
2. what it does for the user, limited to capabilities currently enabled for this tenant;
3. what it will never do (fabricate claims, act outside policy, bypass consent);
4. how to pause or stop it at any time;
5. that its name and style can be changed without affecting what it is allowed to do.

Capability statements derive from the Tool Registry, Provider Registry, Entitlements, and current mode. Scout never claims a disabled capability, such as LinkedIn or mailbox reading. A model may propose a stylistic rewrite of the template, but required statements are structured and validated; a rewrite that drops or alters one is rejected and the template text is used.

## 6. Specialized scope

Conversation and proactive work use a closed, versioned intent registry. An intent outside the career domain receives a short decline and a redirect to what Scout can do. Scout has no general web browsing, general code execution, or open-ended task tools. The closed list of in-scope intents is part of the Conversation module contract; its initial content is **Open**.

## 7. Persona lifecycle

```mermaid
stateDiagram-v2
    [*] --> draft: onboarding persona step opens
    draft --> draft: user edits during onboarding
    draft --> active: agent activation commits
    active --> superseded: user saves a new version
    superseded --> [*]
    active --> deleted: agent deletion workflow
    draft --> deleted: account deleted before activation
```

- One persona version is `active` per agent. Saving an edit creates a new version and supersedes the old one atomically.
- Accepting the default persona is a valid choice and is recorded as `createdBy: system_default` with the user's confirmation.
- Reset restores the current default values as a new version.
- Persona history is retained only as long as needed for audit of what the user saw; retention is **Open**.
- Agent lifecycle (`provisioned`, `ready`, `paused`, `suspended`, `deleting`, `deleted`) is unchanged. Pausing or suspending the agent changes presence, not the persona.
- Persona editing stays available in every agent state except `deleting` and `deleted`, and is unaffected by degradation level.

## 8. Third parties

The persona is user-facing only. External communications are sent as the user, from the user's approved connection, and are never signed with the agent's display name or avatar. Whether and how messages drafted or sent with AI assistance must be disclosed to recipients is **Open** and requires legal review per jurisdiction.

## 9. Events

| Event | Producer | Consumers |
|---|---|---|
| `AgentPersonaDrafted.v1` | Agent Persona | Onboarding (step completion) |
| `AgentPersonaActivated.v1` | Agent Persona | Conversation, presence projection, Audit |
| `AgentPersonaChanged.v1` | Agent Persona | Conversation, presence projection, Context Compiler cache invalidation, Audit |

Payloads carry identifiers and version numbers; display values are reloaded under tenant authorization.

## 10. Failure scenarios

| Scenario | Required behavior |
|---|---|
| Persona field contains instruction-like text | Store as validated data; render as text; never place in an instruction position |
| Persona service unavailable | Render the default presentation; conversation and safety controls stay available; no authority change |
| Preset version retired while active | Keep rendering the pinned version until the user picks another; no silent switch |
| Selected language becomes unsupported | Fall back to the product default and notify the user; legal documents are unaffected |
| Model changes | Persona unchanged; preset evaluation re-runs before the new model serves conversation |
