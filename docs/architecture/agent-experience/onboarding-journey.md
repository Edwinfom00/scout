# Onboarding journey

Status: **Established for M0.10 documentation contracts**. Stage order and content are **Confirmed** product decisions from the M0.10 brief, reconciled with M0.1 and M0.6 gates. Screen layout, motion design, and copy are **Proposed**. Items marked **Open** are unresolved.

This document refines [user journey 1](../../product/user-journeys.md#1-mandatory-onboarding). It adds no authority path: every stage writes through its owning module's command, and only the server-side `ReadinessService` decides activation ([policy and approval](../trust-security/policy-and-approval.md#4-onboarding-and-access-gates)).

## 1. Principles

1. **Mandatory, not coercive.** Every stage must be completed or explicitly decided before activation. No consent is preselected, bundled, or hidden behind animation.
2. **Server truth.** A stage is complete only when its owner has committed the result. A client animation or screen never proves completion.
3. **Resumable.** Progress is durable. The user can leave at any stage and resume on any device at the first incomplete stage.
4. **Immersive but skippable.** Motion, sound, and the globe enhance the journey; each has a reduced-motion and non-visual equivalent with identical outcomes. Legal and consent content is never inside an animation.
5. **The agent is present from the start.** After the persona stage, the user's agent appears with its chosen name, avatar, and presence state. Before activation it can explain and ask, but it holds no operational authority.
6. **Truthful.** Scout never fills an unknown with a guess to make a stage pass.

## 2. Stages

| # | Stage | Owner | Exit condition | Gate (BR-002) |
|---|---|---|---|---|
| 0 | Account and base notices | Identity | Authenticated account, tenant, agent `provisioned`, base privacy notice acknowledged | Yes |
| 1 | AI consent | Consent | AI processing consent decision recorded (section 3) | Yes |
| 2 | Meet and personalize your agent | Agent Persona | Persona version confirmed (default allowed) | Yes |
| 3 | Professional knowledge | Professional Profile, CVs and Files | History captured; extracted or entered facts reviewed; blocking conflicts resolved or marked unknown | Yes (validated profile) |
| 4 | Validated CV | CVs and Files | At least one valid CV version selected (section 4) | Yes |
| 5 | Where you want to work (globe) | Geography | Saved geographic target with remote rules and exclusions (section 5) | Yes |
| 6 | Career objectives | Targeting | At least one role target with seniority, employment, compensation, and exclusions where known | Yes |
| 7 | Tool connections | Connections, Consent | Each offered connection connected, skipped, or deferred | No (optional, BR-003) |
| 8 | Autonomy boundaries | Delegation, Templates, Consent | Initial mode selected; templates reviewed; action-class decisions recorded; policy generated, reviewed in full, and approved | Yes |
| 9 | Agreement | Consent | Current professionally reviewed AI Delegation Agreement version accepted | Yes |
| 10 | Activation | Onboarding, Identity | `ReadinessService` returns `ready`; agent transitions `provisioned → ready` | Result |

Reconciliation with M0.1 journey 1:

- M0.10 moves geography (stage 5) before career objectives (stage 6). Both remain gates; only the order changes.
- Templates are not named in the M0.10 brief. They remain in onboarding inside stage 8 because policy section 7 needs template context.
- Policy generation and approval and agreement acceptance are not named in the brief. They remain mandatory (FR-016, FR-021) inside stages 8 and 9.
- AI consent and persona are new gates (BR-070, BR-071).

The allowed back-navigation: a later stage may send the user back to an earlier one. A material change after policy generation marks the generated policy for regeneration (BR-045) before approval.

## 3. Stage 1: AI consent

Scout cannot extract, classify, rank, or draft for a user without sending private data to an inference provider. AI processing consent is a new, distinct consent record kind, separate from the privacy notice, the policy, the agreement, connector authorization, and action-class consent ([M0.6 distinct records](../trust-security/policy-and-approval.md#3-distinct-authorization-records)).

```text
AiProcessingConsent {
  tenantId
  consentVersion
  noticeVersion
  noticeContentHash
  providersDisclosed[]: { providerKey, processingLocation, dataClasses[] }
  purposes[]
  decision: granted | declined
  decidedAt
  revokedAt?
}
```

- The notice names each inference provider, its processing location, the data classes sent, and the purposes, using the Provider Registry's data-eligibility records. It must not name a provider whose data-processing review is not accepted.
- Declining is recorded. Without AI processing consent, no tenant-private inference runs (`inference.private` denied).
- Whether a declined consent can still reach activation through a manual, inference-free path is **Open** and needs legal review. **Proposed:** activation requires granted AI processing consent, because the agent cannot operate without inference; a user who declines may export or delete their data.
- Revoking AI processing consent after activation pauses the agent (`paused`) with a resolution path; it does not delete data.

**Blocker:** DeepSeek tenant-private processing is blocked until its data-processing and cross-border review is accepted (ADR 0011). Until then, stage 1 cannot offer a lawful consent and stage 3 extraction cannot use inference.

## 4. Stages 3 and 4: professional knowledge and validated CV

Stage 3 builds the validated profile from any combination of:

- manual structured entry;
- CV upload, extraction, and review (FR-003), when private storage and private inference are available;
- conversational capture with the agent, where each answer becomes a typed profile proposal the user confirms.

Every fact carries provenance and a verification state (BR-020, BR-021). Inferred facts remain inferences until confirmed.

Stage 4 produces at least one valid CV version by one of two paths:

| Path | Rule |
|---|---|
| Uploaded CV | Existing FR-003 path: preserved source, extracted facts, resolved blocking issues, selected version |
| Generated CV | **Confirmed (M0.10 brief).** Scout renders a CV only from verified or user-confirmed profile facts. Every rendered claim links to a profile fact. The deterministic renderer uses a versioned template; a model may propose wording, which is validated against the source facts and rejected if it adds, inflates, or alters a claim (QR-001). The user reviews and approves the rendered CV and its hash before it becomes a valid version |

A generated CV is an immutable, content-hashed `CvVersion` with `origin: generated`, the profile version, template version, and fact references. It satisfies the BR-002 CV gate once approved (BR-072).

**Proposed:** a deterministic, inference-free rendering path, so a generated CV does not depend on the blocked private-inference capability. Storage of the rendered artifact still requires accepted private storage.

**Implemented (backend, M2.7):** the generated-CV path, with optional AI wording and an inference-free path, as the master resume ([ADR 0033](../decisions/0033-validated-resume-stage-backend.md)). The uploaded-CV path is not built.

## 5. Stage 5: the globe

**Confirmed (M0.10 brief):** stage 5 uses an interactive MapLibre globe.

**Verified 2026-12-07:** globe projection was released in MapLibre GL JS 5.0.0 (January 2025), set through `setProjection({ type: 'globe' })`, and transitions to Mercator at higher zoom. It reprojects the same Mercator vector and raster tiles, so it still needs a tile source. It is not available in MapLibre Native. Sources: `maplibre.org/roadmap/maplibre-gl-js/globe-view/`, `github.com/maplibre/maplibre-gl-js/releases/tag/v5.0.0`.

Rules:

- The globe is presentation only (M0.4). The saved `GeographicTarget.v1` is validated server-side; the globe never decides eligibility.
- Interaction: rotate and select countries, zoom into cities and regions, set radii, mark exclusions, and set remote rules and remote-eligible countries.
- Every interaction has an equivalent non-map control (searchable country, region, and city lists; numeric radius; remote-rule form) that produces the same target. The globe is never the only way to complete the stage.
- Reduced-motion users get a static map or the list path; no auto-rotation.
- Geocoding receives place-level queries only, never personal addresses (M0.8).
- The agent may describe the selection in plain language ("You are open to remote roles in Germany and onsite roles within 30 km of Lyon"), generated from the saved target, not from the map view.

**Blockers:** the tile source, geocoder, and any bundled country/region boundary dataset are **Open** (M0.8). Public OSM tile and Nominatim servers are not production dependencies. Until a tile source is accepted, the globe cannot ship; the list path is the fallback.

**Implemented (backend, M2.10):** the saved target, server-side validation and place resolution, country, region, and city search on bundled GeoNames data, map points with radii, GeoJSON for MapLibre, and the stage-5 gate ([ADR 0037](../decisions/0037-geographic-targeting-stage-backend.md)). The list path and map points produce the same target.

**Implemented (screen, M2.11):** the globe renders bundled Natural Earth country shapes with no tile server, which leaves detailed tiles to DEC-026. It supports country selection, pins with radii, radar markers, and search, with a section menu and a full list and form equivalent. Reduced motion turns off rotation and animation ([ADR 0038](../decisions/0038-geographic-targeting-stage-screen.md)).

## 5a. Stage 6: career objectives

**Implemented (M2.12):** role targets with levels, other titles, and priority; accepted contract types; optional pay with a floor, a target, and a rule for unpublished pay, in a currency from the ISO 4217 table synced into the database and never converted; preferred industries and skills; deal-breaker title keywords, organizations, and industries; the stage-6 gate; and the `career-fit.1` contract for Matching ([ADR 0039](../decisions/0039-career-objectives-stage.md)). Work arrangements stay in the geographic target. Suggestions come from confirmed profile facts, and optionally from a grounded AI suggestion behind the AI processing consent.

## 6. Stage 7: tool connections

Unchanged from M0.8: optional, per-capability scopes, read and act consent separate, connection is not authority. Only capabilities currently enabled are offered (send-only email is **Proposed**). The stage shows what each connection enables and what it does not, and records skip or defer decisions.

**Implemented (M2.13):** a Connections module with an append-only decision record per tool, LinkedIn, Gmail, Outlook, and Google Calendar recommended and GitHub and Slack optional, read and act access chosen before connecting with nothing preselected, connection recorded only after a server-side Composio check, disconnect recorded before provider cleanup, and the stage complete when every tool is connected, skipped, or deferred. Connecting during onboarding does not require the agreement; using a connection will ([ADR 0041](../decisions/0041-tool-connections-stage.md)).

## 7. Stage 8: autonomy boundaries

1. **Mode.** The user selects Discovery, Copilot, or Autopilot as the initial mode, with a plain description of each authority boundary.
2. **Templates.** The user reviews and customizes communication templates and restricts each by mode and purpose (FR-007).
3. **Action classes.** For Autopilot, the user grants or withholds each action class separately; withholding all is valid (M0.1 policy approval rules).
4. **Policy.** Scout generates the individualized delegation policy (at least ten rendered pages), shows it in full with export, and the user approves the exact version and hash. A summary is never a substitute.

Personality and persona settings are not inputs to the generated policy's authority content.

**Implemented in part (M2.14):** the initial mode, separate provisional email-send action-class decisions for eligible Gmail and Outlook connections, and four versioned English/French communication templates with resolved previews and mode eligibility ([ADR 0042](../decisions/0042-autonomy-boundaries-and-templates.md)). The generated policy, canonical rendering, export, full review, and approval are not built, so stage 8 remains in progress after these boundaries are set.

**Implemented (M2.15):** a deterministic sixteen-section policy generated from the confirmed records and boundaries, stored as an immutable version with input and content fingerprints, rendered as an A4 PDF of at least ten pages with export, shown in full in a reader with read tracking, and approved by exact version and hash after acknowledging the communication, connected tools, authority matrix, and required confirmations sections. Approval completes stage 8; a later input change makes the policy outdated and invalidates the stage until a new version is approved. The policy is written in English or French from the app locale ([ADR 0043](../decisions/0043-delegation-policy-generation-and-approval.md)).

## 8. Stage 9: agreement

Unchanged from M0.6. The current professionally reviewed AI Delegation Agreement is shown in full with export and accepted affirmatively.

**Blocker:** the agreement is a draft. Until it is professionally reviewed and approved, this stage is unavailable and activation cannot occur ([policy and approval](../trust-security/policy-and-approval.md#4-onboarding-and-access-gates)).

**Implemented (M2.16):** the stage screen with the full agreement, a contents rail and read progress, a Markdown export of the hashed text, one confirmation per required section, a final acceptance bound to the exact version and fingerprint, re-consent and draft notices, and a receipt. Acceptance requires every earlier stage to be finished. While no version is offered, the stage stays unavailable as described above ([ADR 0044](../decisions/0044-agreement-stage.md)).

## 9. Stage 10: activation

```mermaid
sequenceDiagram
    participant U as User
    participant W as Web app
    participant R as ReadinessService
    participant I as Identity
    participant P as Agent Persona
    U->>W: Activate
    W->>R: evaluate(tenant) from trusted state
    alt all gates pass
        R->>I: transition agent provisioned → ready
        I->>P: activate persona draft
        I-->>W: AgentActivated.v1 (committed)
        W-->>U: activation sequence
    else gate missing
        R-->>W: denied + reason codes + resolution paths
        W-->>U: show what is missing
    end
```

- The activation sequence plays only after `AgentActivated.v1` is committed and projected. It never plays optimistically.
- **Confirmed (M0.10 brief):** activation is cinematic. **Proposed** content: the avatar wakes, the agent introduces itself (identity-and-persona section 5), restates its mode and boundaries, says what it will do first, and shows where the stop control is.
- The sequence is skippable, has a reduced-motion version, and takes no decision. Skipping it changes nothing.
- Activation does not start an external action. It may admit an initial Discovery mission only if mode, budget, entitlement, and scheduling configuration allow it; missing configuration leaves the agent `ready` and idle with a visible reason.

**Implemented (M2.17):** a readiness checklist over twelve owner gates with reason codes and resolving stages, a declined AI consent denied as a fail-safe while DEC-023 is Proposed, an input-free activation that records `provisioned → ready` in Identity with an evidence fingerprint, the post-commit sequence (no stop control is shown, because none exists yet), and an activation receipt. The persona draft is not activated; its version id is recorded in the activation evidence. No mission is admitted, so the agent stays idle ([ADR 0045](../decisions/0045-readiness-and-agent-activation.md)).

## 10. State, events, and resumption

```text
OnboardingProgress {
  tenantId
  journeyVersion
  stages[]: { stageKey, state: not_started | in_progress | completed | skipped | invalidated, evidenceReference?, updatedAt }
  currentStage
}
```

- `journeyVersion` pins the stage list. A user mid-journey keeps their version; a new mandatory stage applies at next resume with a visible explanation.
- `invalidated` marks a completed stage whose input changed upstream (for example, a profile correction after CV generation).
- Each stage completion emits `OnboardingStageCompleted.v1`. Activation emits `AgentActivated.v1`.
- Onboarding is the existing limited onboarding access state: it never grants operational access (ARC-182).

## 11. Failure scenarios

| Scenario | Required behavior |
|---|---|
| User leaves mid-stage | Durable progress; resume at the first incomplete stage |
| Inference unavailable or not consented | Manual entry and deterministic paths remain; extraction and conversational capture are labeled unavailable |
| Private storage unavailable | Upload is unavailable; manual entry and generated-CV review continue; the CV gate cannot pass until a valid CV artifact can be stored |
| Tile source unavailable | List-based geography path; same saved target |
| Generated CV wording adds an unsupported claim | Reject the proposal; render from template text; record the validation failure |
| Agreement not yet approved for live use | Stage 9 unavailable; activation denied with a clear reason |
| Activation request with a missing gate | Deny with reason codes and resolution paths; no animation |
| Client claims a stage is complete | Ignored; only owner-committed state counts |
