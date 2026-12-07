# 0011: Provider-agnostic integration architecture

Status: **Accepted**
Date: 2026-12-07

## Context

ADR 0001 validated Composio, DeepSeek, Trigger.dev, UploadThing, and MapLibre, kept Daytona optional, and kept LinkedIn disabled until verified. ADR 0006 placed vendors behind capability-specific ports. M0.5 added the Tool Registry, M0.6 defined authority and credential invariants, and M0.7 defined provider budgets and degradation. Not yet defined: how capabilities are discovered and verified, how OAuth connections and webhooks behave, where provider-wide health and rate state live without tenant identity, how routing prefers native paths under budget, and what the providers actually permit.

Verification of current provider documentation on 2026-12-07 found material constraints: LinkedIn's self-serve access is limited to sign-in and posting; every Gmail read scope is restricted and requires an annual third-party security assessment; UploadThing private files are not available on its free plan; DeepSeek's terms make Scout responsible for end-user data delegation, and API data handling is not documented in the pages reviewed; Trigger.dev Free allows only 10 schedules; public OSM tile and geocoding servers are unsuitable as production dependencies.

M0.8 is a documentation milestone. This record authorizes no application code, dependency, provider account, OAuth client, webhook, schema, job, or infrastructure.

## Decision

- Keep Scout-named capability ports. Brokers and vendors are adapter targets. Extend descriptors with vendor operation versions, scope sensitivity, data sent, idempotency, rate-limit unit, cacheability, and fallback group.
- Discovery (static catalog, provider probe, connection introspection, step resolution) only narrows. Enablement requires an accepted, expiring `ProviderVerificationRecord`, configuration, a provider budget, and operator activation.
- Add a Foundation **Provider Registry** module with no tenant identity for provider descriptors, verification records, data eligibility, health, circuits, and app-level rate buckets. Expand PAR **Connections** to own the OAuth lifecycle, capability sets, credential references, subscriptions, cursors, per-connection buckets, health, and the connector webhook inbox.
- Credentials stay with the broker or an accepted secret store. Scout keeps opaque references, sends the broker a keyed pseudonym rather than tenant identity, and verifies account ownership before each call.
- Verify, durably receive, and deduplicate webhooks before acknowledging. Treat notifications as cursor hints; re-check authority before every fetch. Renew subscriptions from Scout-owned records through fixed platform wake-ups.
- Resolve providers deterministically through native-first tiers (deterministic, reuse, free native, included allowance, metered). Track free tiers as partitioned budgets, time-shift deferrable inference to published off-peak windows, and apply provider-unit rate buckets and provider-fault circuits.
- Permit fallbacks only when side-effect class, disclosure, and evidence quality are preserved. Identity-bound actions such as email send have no fallback.
- Add provider data eligibility as a policy input. Tenant-private data classes go only to providers whose data-processing review is accepted for that class.
- Report ambiguous external effects without native idempotency or reconciliation as `unknown` and route them to the user.
- Keep LinkedIn, mailbox reading, Daytona, uploads on plans without private access, and tenant-private inference before data-processing acceptance disabled.

Send-only email as the first connected-tool action, deterministic `Message-ID`, direct first-party mail adapters as alternative bindings, and self-hosted map tiles are **Proposed**. OAuth client ownership, broker commercial and retention terms, storage plan and region, DeepSeek data-processing acceptance, tile and geocoder providers, and all numeric values are **Open** in the [integrations specification](../integrations/README.md).

## Consequences

- The first connected-tool release is constrained to sensitive-scope send capabilities, because read scopes carry a recurring assessment.
- CV upload requires a paid storage plan before launch, and tenant-private inference requires a legal and data-processing review. Both block onboarding-critical features until resolved.
- Provider facts become versioned verification evidence with expiry, so pricing or terms changes disable affected capabilities instead of silently changing cost or compliance.
- The module map gains Provider Registry; Connections gains lifecycle, subscription, and inbox responsibilities.
- Replacing Composio with direct adapters later changes bindings and verification records, not ports or product rules.

## Alternatives considered

- Expose broker actions directly to the model as tools: rejected because it couples authority to a vendor catalog and lets catalog changes add capabilities.
- Put provider health and rate state in the PAR Tool Registry: rejected because GDE also calls providers and cannot depend on PAR.
- Treat webhook payloads as data: rejected because payloads are unauthenticated in content, unordered, and may outlive consent.
- Fall back to another mailbox or a Scout mail service when a connector fails: rejected because it changes the sender, which is part of the approved action.
- Request broad mail scopes up front for future features: rejected by least privilege and by the restricted-scope assessment burden.
- Use public OSM tile and Nominatim servers in production: rejected by their usage policies.
- Enable LinkedIn through automated page retrieval: rejected until contractual review; self-serve APIs do not support Scout's use cases.

## Verification

Provider evidence and sources are in the [provider capability matrix](../integrations/provider-capability-matrix.md). Contracts are in the [integrations specification](../integrations/README.md). Implementation evidence is defined in [M0.8 acceptance criteria](../integrations/acceptance-criteria.md) and ARC-210 through ARC-218. No runtime, dependency, account, or webhook is initialized.
