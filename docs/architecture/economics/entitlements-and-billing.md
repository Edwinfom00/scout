# Entitlements and future billing

Status: **Established for M0.7 documentation contracts**, except items marked **Proposed** or **Open**. No payment provider, price, plan beyond the free plan, currency, tax, or refund rule is selected. Payments are not implemented.

## 1. Free-first business model

**Confirmed:**

- The MVP offers onboarding, profile and CV validation, geographic targeting, Discovery, Copilot, bounded Autopilot, templates, and opportunity management without a required subscription (BR-060).
- Free-first is not unlimited model, search, storage, connector, or compute usage (BR-061).
- Paid tiers and purchasable extensions require a later product decision (BR-062).

**Established sustainability principles:**

- Shared discovery and indexing cost is paid once and amortized across all users.
- Personal consumption is bounded by the weekly quota and the tenant internal envelope.
- The reuse ladder and deterministic skills keep the marginal cost of a typical mission close to zero when nothing has changed.
- Global spending caps and degradation protect the free service from cost spikes without removing safety features.

## 2. Free-tier limitations

| Entitlement key | Status | Value |
|---|---|---|
| `autonomous_seconds_per_period` | **Confirmed** ceiling | At most 18,000 |
| `active_missions` | **Open** | Not selected |
| `permanent_mission_min_interval` | **Open** | Not selected |
| `concurrent_executions` | **Open** | Not selected |
| `cv_versions` and `artifact_storage_bytes` | **Open** | Not selected |
| `connected_tools` | **Open** | Not selected |
| `templates` | **Open** | Not selected |
| `interactive_inference_envelope` | **Open** | Not selected |
| `external_search_fallback_per_period` | **Open** | Not selected |
| `export_frequency` | **Open** | Not selected |

A missing value disables the governed capability or admits zero units. It never means unlimited.

## 3. Commercial usage restrictions

**Proposed** (BR-063, BR-064), requiring product acceptance and professional legal review before presentation to users:

- The free tier serves one individual's own career search.
- Not permitted: operating Scout on behalf of other people for payment, recruiter or staffing-agency use (already a non-goal), resale or sublicensing, creating multiple accounts to multiply quota, automated or scripted access outside the product interface, and bulk extraction of the shared opportunity index.
- Users keep full export of their own personal data; restrictions never limit data-subject rights.

**Established enforcement properties:**

- Controls are deterministic: structural limits, per-tenant rate limits, no bulk index export, and one persistent agent per tenant.
- Suspected abuse may place the agent in the existing `suspended` state through an audited operator decision. A model judgment alone never suspends, terminates, or deletes an account.
- Enforcement never deletes user data and never cancels already accepted external effects. Reinstatement follows the M0.5 readiness recheck.

## 4. Entitlement model

The Entitlements module owns plan definitions and tenant assignments. Budget and Cost, Execution, and the central policy decision read entitlements through public queries.

```text
PlanVersion {
  planKey
  version
  status: draft | active | retired
  features: { featureKey: enabled | disabled | limited }
  quotas: { entitlementKey: { limit, period } }
  validFrom
}

TenantEntitlementAssignment {
  tenantId
  planKey
  planVersion
  source: default_free | operator_grant | billing
  effectiveFrom
  effectiveUntil?
  reasonCode
  assignedBy
}

EntitlementDecision {
  featureKey | entitlementKey
  result: allowed | limited | denied
  effectiveLimit?
  planVersion
  ceilingApplied?
  reasonCode
}
```

- **Closed registry.** Feature and entitlement keys are a versioned, closed set. An unknown key is denied.
- **Ceilings win.** Effective limit = minimum of plan value, product hard ceiling, operator configuration, and current degradation level. A plan validated with `autonomous_seconds_per_period` above 18,000 is rejected until BR-050 is formally amended.
- **Not authority.** An allowed entitlement lets Scout offer a capability. Policy, consent, mode, capability verification, and budget are still required. Entitlement is one more deny-by-default input to the central policy decision.
- **Immutable versions.** A plan change creates a new version. Executions record the entitlement version used at admission and recheck it before each unit.
- **Default.** Each tenant has a `default_free` assignment created with its persistent agent.

### Entitlement changes

- **Increase:** applies to new admissions immediately. Weekly time cannot rise above the ceiling.
- **Decrease mid-period:** remaining = minimum of current remaining and (new allowance − charged in period). Held reservations complete; no retroactive charge.
- **Downgrade below current usage (Proposed BR-065):** nothing is deleted. Excess active missions are paused, and the user selects which stay active within the new limit. Excess stored artifacts stay readable but new uploads are denied until under the limit.
- Every change emits a versioned `TenantEntitlementChanged` event and an audit fact.

## 5. Future billing contracts

Billing is **not implemented**. The contract below lets a later milestone add payments without changing ledger, entitlement, or authority semantics.

```text
BillingPort (disabled) {
  provider-agnostic; no provider selected
}

BillingProviderEvent {
  providerEventId
  kind: subscription_activated | subscription_changed
      | payment_failed | subscription_ended
  providerAccountReference
  planReference
  occurredAt
}
```

- A provider event enters through a signature-verified, idempotent inbox, maps to a Scout `BillingAccount`, and can only issue an `EntitlementAssignmentRequested` command. Scout's entitlement decision remains authoritative.
- Payment failure leads to a grace period and then reassignment to the free plan, never account suspension or data deletion. Grace length is **Open**.
- Usage-based pricing, if accepted, rates the existing ledger `settle` entries, which already carry stable IDs, dimensions, quantities, and periods. Internal provider cost money is never presented as a user charge.
- Raising autonomous time for paid plans requires amending BR-050 first under BR-062.
- Pricing, currency, taxes, invoices, refunds, chargebacks, and payment-provider selection are **Open** and require product, legal, and security review.
- Payment credentials never enter Scout storage, models, events, or logs; a future provider must host payment data entry.
