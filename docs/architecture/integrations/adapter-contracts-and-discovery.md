# Adapter contracts and capability discovery

Status: **Established for M0.8 documentation contracts**, except items marked **Proposed** or **Open**. Schemas are logical contracts; physical tables, SDKs, and code paths are not selected.

This document refines the [provider port requirements](../providers-and-deployment.md#port-contract-requirements) and the [Tool Registry](../agent-runtime.md#provider-agnostic-tool-registry). It does not replace either.

## 1. Layering

```mermaid
flowchart LR
    S[Skill step / use case] --> TR[Tool Registry: resolve capability]
    TR --> PR[Provider Registry: provider state, health, rate buckets]
    TR --> CN[Connections: tenant connection, scopes, health]
    TR --> PD[Central policy decision + Cost Guard + Budget]
    PD --> G[Execution grant]
    G --> P[Capability port]
    P --> A[Provider adapter]
    A --> V[Vendor API or broker]
```

| Layer | Owns | Never does |
|---|---|---|
| Capability port | Scout-named operation, input/outcome schema, side-effect class, error taxonomy | Import vendor types; hold credentials |
| Provider adapter | Mapping to one vendor or broker, timeouts, retries, normalization, receipts | Decide authority, pick a fallback, or persist domain state |
| Provider Registry (Foundation) | Provider descriptors, adapter versions, verification records, provider health, circuits, shared rate buckets | Hold tenant identity, connections, or consent |
| Connections (PAR) | Tenant connections, granted scopes, credential references, subscriptions, connection health | Store raw tokens; grant action authority |
| Tool Registry (PAR control) | Capability contracts, binding selection for a step | Bypass policy, Cost Guard, or Connections |

A broker such as Composio is an adapter target, not a port. Scout ports name Scout operations (`email.send`, `email.read_message`, `identity.read_linkedin_profile`), never broker action slugs.

## 2. Provider descriptor

```text
ProviderDescriptor {
  providerKey                     e.g. composio, deepseek, uploadthing
  providerClass                   broker | first_party_api | infrastructure | client_library | sandbox
  adapterVersions[]               supported, with compatibility range
  termsReviewRef                  commercial, data-use, and free-tier review record (Open until accepted)
  dataProcessingProfile           regions, retention, training use, subprocessors (verified | unverified)
  pricingModel                    free | free_tier | prepaid | metered | subscription, with price-book ref
  rateLimitModel                  documented limits and the unit they apply to
  webhookProfile                  verification method, replay window, event ID field, renewal need
  status                          proposed | verified | enabled | degraded | disabled | retired
  killSwitchScopes[]              provider, capability, action class
}
```

`status = verified` requires a `ProviderVerificationRecord` (section 5). `enabled` additionally requires accepted configuration, a configured provider budget ([M0.7](../economics/cost-controls-and-degradation.md#4-provider-budgets)), and operator activation. A provider with unverified data processing cannot receive tenant-private data.

## 3. Capability descriptor

Each binding extends the M0.2 `ProviderCapability` and M0.5 `ToolCapability` contracts with integration facts:

```text
IntegrationCapability {
  capabilityKey                   Scout operation name
  providerKey, adapterVersion
  vendorOperationRef              pinned vendor endpoint, broker action slug, and toolkit/API version
  requiredVendorScopes[]          exact OAuth scopes or permissions
  scopeSensitivity                none | sensitive | restricted (vendor classification)
  accountKinds[]                  e.g. consumer, workspace, organization; unsupported kinds listed
  sideEffectClass                 none | read_private | write_private | external_communication | external_publication
  idempotency                     native_key | lookup_reconcile | none
  reconciliation                  how to prove an ambiguous submission happened or not
  dataSent                        minimum field list leaving Scout
  costUnit                        call | token | byte | second, with price-book entry
  rateLimitBucket                 provider | app | user_per_app | mailbox | account
  cacheability                    none | public_ttl | private_ttl | content_addressed
  fallbackGroup                   capability-compatible alternatives, or none
  verification                    record ID and status
}
```

Rules:

1. A capability with `idempotency = none` and `sideEffectClass` of `external_communication` or `external_publication` is permitted only in Copilot with exact approval, and an ambiguous outcome is reported `unknown` to the user. It is never retried automatically.
2. `restricted` scope capabilities stay disabled until the vendor's restricted-scope requirements are documented as met for the binding's OAuth client (see [capability matrix](provider-capability-matrix.md)).
3. `dataSent` is enforced by the adapter's request mapper, not by convention. Extra fields fail adapter tests.

## 4. Capability discovery

Discovery identifies what *could* run. It never enables anything.

| Stage | Input | Output | Authority effect |
|---|---|---|---|
| Static catalog | Adapter code and pinned vendor versions | Candidate `IntegrationCapability` set | None |
| Provider probe | Provider descriptor, health check, published schema version | Provider health and schema-drift result | Can disable; cannot enable |
| Connection introspection | Granted scopes and account kind returned by the provider or broker after OAuth | `ConnectionCapabilitySet` per connection | Narrows to what was granted |
| Step resolution | Tool Registry request for one step | Narrowed tool schema and opaque binding reference | Still requires policy, consent, budget, grant |

```text
ConnectionCapabilitySet {
  tenantId, connectionId
  providerKey, accountKind
  grantedScopes[]                 as reported by the provider, never as requested
  derivedCapabilities[]           capabilities whose requiredVendorScopes are all granted
  missingForRequested[]           capabilities the user asked for but did not grant
  observedAt, sourceOfTruth       provider_introspection | broker_metadata
  version
}
```

- Granted scopes are re-read on connect, refresh, a `scope_changed` signal, and periodic health checks. A difference from the recorded set quarantines the connection's capabilities until reconciled ([M0.6 failure table](../trust-security/policy-and-approval.md#7-failure-scenarios)).
- Broker tool listings and model-visible tool catalogs are never a discovery source of truth. A newly published broker action has no Scout capability until a versioned `IntegrationCapability` is added and verified.
- Vendor schema drift (unknown required field, removed field, changed type) quarantines the affected capability. Adapters reject unknown response shapes instead of guessing.

## 5. Verification record

```text
ProviderVerificationRecord {
  recordId, providerKey, capabilityKey?
  verifiedAt, verifiedBy, expiresAt or reviewTrigger
  sources[]                       URL, retrieval date, and quoted fact
  technicalBehavior               observed request/response, errors, limits
  contractualPermission           terms clause, partner program, or free-tier restriction
  scopesAndReview                 scopes, vendor app review, security assessment status
  dataProcessing                  region, retention, training use, deletion
  consentUx                       what the user is shown before connecting
  sideEffectsAndReconciliation
  failureHandling
  status                          draft | accepted | rejected | expired
}
```

A verification record expires on a vendor terms or pricing change, an adapter major version change, or its review date. An expired record disables the capability for new work. LinkedIn capabilities require this record per operation ([BR-015](../../product/business-rules.md)); documentation research in this milestone is evidence for a record, not an accepted record.

## 6. Normalized adapter outcome

```text
AdapterOutcome {
  status                          success | rejected | retryable | unavailable | ambiguous | requires_user
  reasonCode                      stable Scout code
  providerReceipt?                vendor request/message/run ID, never a credential
  idempotencyEvidence?            native key echo or lookup result
  usage                           units, tokens, bytes, seconds for settlement
  rateLimit?                      retryAfter, bucket, remaining if reported
  normalizedPayload?              schema-validated, untrusted until domain validation
  observedAt, adapterVersion
}
```

Mapping guidance:

| Vendor signal | Outcome |
|---|---|
| 2xx with valid schema | `success` (still untrusted data) |
| 400/422 validation, policy refusal | `rejected` |
| 401/403 token invalid, consent revoked | `requires_user` and connection health `reauthorization_required` |
| 403/429 rate or quota exceeded | `retryable` with `retryAfter`; feeds the rate bucket |
| 5xx, timeout before send | `retryable` or `unavailable` per circuit state |
| Timeout or connection loss after send for a side effect | `ambiguous`; reconcile, never resubmit blindly |
| Unknown response shape | `unavailable` with `schema_drift`; quarantine capability |

## 7. Contract tests

Every binding ships fixtures for: success, each rejection code, token expiry and refresh, revoked consent, scope narrowed, rate limit with and without `Retry-After`, 5xx, timeout before and after send, duplicate request, schema drift, partial page, oversized payload, webhook replay, and provider unavailability ([ARC-041](../acceptance-criteria.md)). Fixtures contain synthetic data only.
