# Integrations

Status: **Established for M0.8 documentation contracts**, except items explicitly marked **Proposed** or **Open**.

M0.8 defines how Scout reaches external providers without coupling product rules to vendors: adapter contracts, capability discovery, OAuth lifecycle, webhooks, credential isolation, connection health, native-first and budget-aware routing, resilience, and the provider-specific facts that bound what is possible. It refines [provider ports](../providers-and-deployment.md), the [Tool Registry](../agent-runtime.md#provider-agnostic-tool-registry), [trust and security](../trust-security/README.md), and [economics](../economics/README.md). It authorizes documentation and [ADR 0011](../decisions/0011-provider-agnostic-integration-architecture.md) only. It does not authorize application code, dependency installation, provider accounts, OAuth clients, webhooks, schemas, jobs, deployments, or infrastructure.

## Map

| Document | Source of truth for |
|---|---|
| [Provider capability matrix](provider-capability-matrix.md) | Verified provider facts, free-tier and commercial restrictions, LinkedIn's actual access, unresolved limitations, sources |
| [Adapter contracts and capability discovery](adapter-contracts-and-discovery.md) | Layering, provider and capability descriptors, discovery stages, verification records, normalized outcomes, contract tests |
| [Connections, OAuth, credentials, and health](connections-oauth-and-credentials.md) | Connection model, OAuth lifecycle, credential isolation, revocation, health monitoring, connection events |
| [Webhooks and realtime events](webhooks-and-realtime-events.md) | Inbound verification, inbox, cursor-based processing, subscription renewal, SSE connection topics |
| [Routing, resilience, and cost](routing-resilience-and-cost.md) | Native-first tiers, deterministic route resolution, budget-aware routing, caching, rate limits, circuit breakers, fallbacks |
| [Policy, external actions, documents, and intelligence](external-actions-and-documents.md) | Enforcement points, permission matrix, idempotent email send, private document storage, intelligence boundaries |
| [M0.8 acceptance criteria](acceptance-criteria.md) | Verifiable evidence required before implementation and release |

## Integration invariants

1. **Ports name Scout operations.** Domain and skill code uses Scout capability keys. Vendor SDK types, broker action slugs, and model-visible tool names never cross the adapter boundary.
2. **Discovery never enables.** Catalogs, broker tool lists, and granted scopes narrow what is possible. Enablement needs an accepted verification record, configuration, a provider budget, and operator activation.
3. **A connection is not authority.** Connecting proves technical access only. Policy, consent, mode, budget, and a one-use grant are still required.
4. **Credentials stay with their holder.** Scout stores opaque references. Tokens, broker keys, signing secrets, and signed URLs never reach clients, models, events, task payloads, SSE, logs, or memory.
5. **Inbound is untrusted.** Webhooks are verified, durably received, deduplicated, and treated as cursors. Payload identity and content never authorize or establish facts.
6. **Native before paid.** Deterministic, reused, and free native paths are tried before included allowances and metered providers. Free tiers are budgets, not free money.
7. **Routing is deterministic.** Configuration selects bindings and fallbacks. A model cannot choose a provider. Fallbacks must preserve side-effect class, disclosure, and evidence quality.
8. **Identity-bound actions have no fallback.** An email is sent from the approved connection or not at all.
9. **Ambiguity is reported, not repeated.** Without provable idempotency or reconciliation, an uncertain external effect is `unknown` and goes to the user.
10. **Private data goes only to eligible providers.** A provider receives a data class only after its data-processing review is accepted for that class.
11. **Unverified means disabled.** LinkedIn, mail reading, Daytona, private uploads on an unsuitable plan, and private inference before review all fail closed.

## Verified versus unresolved

| Topic | Verified (2026-12-07) | Unresolved |
|---|---|---|
| LinkedIn | Self-serve access is limited to OIDC sign-in (`openid`, `profile`, `email`) and posting (`w_member_social`). Talent, Sales, and Marketing APIs are partner programs | Partner eligibility; contractual automation limits need legal review. All capabilities disabled |
| Gmail | `gmail.send` is sensitive; every read scope is restricted and needs an annual third-party assessment; Standard Tier never charges | Who carries verification (broker-managed or Scout-owned client) |
| Outlook | `Mail.Send` delegated works for work and personal accounts; `sendMail` returns 202 with no ID; tenants can restrict consent to verified publishers | Publisher verification; admin-consent experience |
| Composio | Free plan limits; managed OAuth allowed in production; connection statuses; webhook HMAC signing | Multi-tenant commercial terms; retention without zero data retention; idempotency support |
| UploadThing | Private files and regions are paid-plan features; default region is US West | Plan, region, signed URL lifetime, callback signing, scanning |
| DeepSeek | Models, prices with off-peak rates, account concurrency, `user_id` KV-cache isolation (exposed by the AI SDK), Open Platform controller obligations; AI SDK model strings default to Vercel AI Gateway | API data retention, training use, and location for developer apps; cross-border review |
| Trigger.dev | Free plan concurrency, 10 schedules, 1-day logs; idempotency scopes and TTL; payload offload | Plan selection |
| MapLibre | Public OSM tile and Nominatim policies forbid heavy or autocomplete use and have no SLA | Tile and geocoder providers |
| Daytona | Pricing; per-sandbox egress control only from Tier 3 | Isolation decision; remains disabled |

## Module ownership added by M0.8

- **Provider Registry (Foundation, new):** provider descriptors, adapter versions, verification records, provider data eligibility, provider health, circuit state, and app-level rate buckets. It holds no tenant identity, so GDE and PAR can both depend on it.
- **Connections (PAR, expanded):** OAuth lifecycle, connection capability sets, credential references, provider subscriptions and cursors, per-connection rate buckets, connection health, and the connector webhook inbox.
- **CVs and Files (PAR, clarified):** pending artifacts, upload callbacks, quarantine, signed access, and storage deletion.
- **Tool Registry (PAR control, unchanged authority):** resolves bindings using Provider Registry and Connections queries; still cannot bypass policy, Cost Guard, or Budget.

See [domain modules](../domain-modules.md#m08-integration-ownership).

## Status

- **Established:** the layering, descriptors, discovery stages, OAuth lifecycle and credential rules, webhook pipeline, routing order, circuit and rate-limit semantics, fallback rules, enforcement points, idempotent send behavior, private storage lifecycle, and the invariants above.
- **Proposed:** send-only email as the first connected-tool action (Gmail `gmail.send`, Outlook `Mail.Send`); deterministic `Message-ID`; direct first-party Gmail and Graph adapters as alternative bindings behind the same ports; self-hosted OSM-derived tiles and manual geometry as the native map path.
- **Open:** OAuth client ownership; Composio commercial and retention terms; restricted-scope assessment ownership; Microsoft publisher verification; UploadThing plan, region, and signed URL lifetime; DeepSeek data-processing acceptance; tile and geocoding providers; every threshold, window, TTL, and margin; Daytona activation.

Unresolved items stay configurable and disabled. An implementing agent must not select a provider plan, OAuth client model, region, or numeric value because a document needs one.
