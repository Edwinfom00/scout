# Policy, permissions, and human approval

Status: **Established for M0.6 documentation contracts**. Exact runtime schemas, grant expiry values, and unresolved product lists are not selected here.

## 1. Central policy decision

Every private operation and external side effect must pass through the same deterministic control-plane decision, regardless of entry point, schedule, worker, skill, model, or provider. The decision consumes trusted and versioned inputs:

```text
PolicyDecision = evaluate(
  trustedActorAndTenant,
  operation, resource, purpose, mode,
  onboardingState, agreementVersion,
  delegationPolicyVersion, consentVersions,
  connectorScopes, capabilityVerification,
  evidenceAndRecipientState, budgetAndCostReservation,
  idempotencyState, cancellationAndKillSwitch,
  configurationVersion, currentTime
)
```

Agent persona and personality are never decision inputs (M0.10, BR-073). The result is `allow`, `deny`, or `requires_user`, accompanied by stable reason codes, evaluated versions, and non-sensitive evidence references. `allow` is not a reusable workflow-wide permit. A side-effect decision creates a short-lived execution grant bound to the exact tenant, execution, step, capability, target, recipient if applicable, final payload hash, policy version, consent version(s), connection/capability version, budget reservation, idempotency claim, and expiry.

Missing inputs, policy conflicts, stale evidence, expired approval, unavailable control-plane dependencies, disabled capabilities, or unknown configuration deny the operation. The user-facing response distinguishes denial from operational failure; neither becomes a success-shaped fallback.

## 2. Permission dimensions

Every permission record answers all of the following; a wildcard or omitted dimension never means “all.”

| Dimension | Required constraint |
|---|---|
| Principal | Authenticated account and tenant membership, or a named system execution bound to its owner |
| Subject | Resource or record class and tenant ownership |
| Operation | Exact read, create, update, delete, export, draft, send, submit, or other named operation |
| Purpose | User-visible purpose, such as profile extraction or a specified application action |
| Mode | Discovery, Copilot, or Autopilot; mode cannot be elevated by a model or request payload |
| Scope | Data fields, connected-tool scopes, action class, and any allowed target set |
| Conditions | Freshness, verified facts, policy rules, approvals, budget, capability status, and idempotency |
| Lifetime | Version, grant time, expiry, revocation time, and reapproval trigger |
| Provenance | Who/what requested the permission and the versioned notice or screen acknowledged |

### Permission matrix

| Capability | Discovery | Copilot | Autopilot | Additional gate |
|---|---|---|---|---|
| Read tenant-owned profile, CV facts, preferences, and matches | Only for authorized user-visible discovery | For the selected task | Only for the approved mission and minimum required fields | Tenant scope and onboarding readiness |
| Retrieve public opportunity sources | Approved bounded retrieval | Approved bounded retrieval | Approved bounded retrieval | Source operation enabled, compliant, and cost-bounded |
| Read a connected account | No connected-tool access implied | Separate read consent and exact purpose | Separate read scope plus current action-class authority where used | Healthy connection and provider scope |
| Draft text or prepare an application | No external action; may present discovery explanation | Yes, as a proposal | Yes, as a proposal inside policy | Evidence references, fact checks, policy constraints |
| Send, submit, or otherwise act externally | Never | Only after approval of exact recipient/target and final payload | Only for separately approved action class and verified recipient/target | Immediate preflight, valid grant, idempotency and current facts |
| Change verified profile facts, policy, mode, or consent | No | User command only | Never | Authenticated owner command; immutable version on material change |
| Delete/export personal data or revoke authority | User command only | User command only | Never | Ownership validation; revocation precedes asynchronous processing |
| Legal attestation, unsupported claim, uncertain recipient, unknown required answer | No | Pause and ask user; do not submit | Pause and ask user; do not submit | Non-delegable; no generic Autopilot exception |

**Discovery** may read authorized public sources and tenant-scoped inputs needed to produce private recommendations, but it has no authority to contact an employer, alter a connected account, submit an application, or communicate on the user's behalf. This is consistent with the distinction between source retrieval and user-directed external action.

## 3. Distinct authorization records

The following are independently versioned or recorded and never substitute for one another:

1. **Service agreement acceptance:** acceptance of the current professionally reviewed platform terms. Required before operational workspace activation; it is not an action permission.
2. **Delegation policy approval:** user acceptance of the current individualized policy version and hash. It defines what may be delegated but does not connect a provider or grant a technical OAuth scope.
3. **Privacy notice acknowledgement:** records the notice version shown and relevant acknowledgement; it does not supply an otherwise missing legal basis.
4. **Connector authorization:** the identity provider's grant and Scout's record of provider, connection, exact scopes, status, and revocation. Read and write scopes remain distinct.
5. **Action-class consent:** tenant-granted, versioned permission for a named class of Autopilot actions and its limits.
6. **Human action approval:** a one-action approval for a particular target, recipient, final content, and payload hash.
7. **AI processing consent (M0.10):** consent to send named tenant-private data classes to named inference providers, at named processing locations, for named purposes. Required before any tenant-private inference; it is not agreement acceptance, policy approval, or action consent ([onboarding journey](../agent-experience/onboarding-journey.md#3-stage-1-ai-consent)).

A consent record has at least: tenant and actor; consent kind; subject and purpose; exact scopes and excluded scopes; displayed policy/notice version and content hash; timestamp; capture method; expiry or review condition; status; revocation timestamp/reason; and the work/grants invalidated by a change. Consent must be affirmative, informed, unbundled by scope, and reversible through a discoverable control.

## 4. Onboarding and access gates

| State | Allowed activity | Blocked activity |
|---|---|---|
| `account_created` | Authentication, base service/notice review, access to the constrained onboarding flow | Operational features, external actions, autonomous missions |
| `onboarding_in_progress` | Capture/import, private CV upload, validation, targets, geography, optional connector setup, agreement/policy review | Operational workspace, background action, use of unapproved connectors |
| `ready` | Operational workspace after all required gates pass | Any operation lacking its own current scope and checks |
| `paused` | Review status, manage data/consents, resume or delete commands | New autonomous work and new side effects |
| `deleting` | Deletion status, export where still allowed, recovery/support contact | New ingestion, retrieval, model use, missions, or actions |
| `deleted` | Only the minimum retained deletion receipt or legal record if separately authorized | Normal account/workspace access and all personal processing |

Before `ready`, the server must verify account and tenant membership; recorded AI processing consent decision; confirmed agent persona; validated profile; at least one valid CV; at least one target; geographic preferences; no unresolved blocking evidence conflict; selected initial mode; approval of the current policy version; acceptance of the current professionally reviewed agreement version; and all mandatory notice acknowledgements. Connected tools remain optional except when a selected action needs one. A missing required gate denies activation with a specific resolution path.

The onboarding shell is deliberately limited to completing, reviewing, exporting, or declining setup. It is not operational platform access. Since the current agreement document is explicitly a draft, it must not be used for live acceptance until review and approval is complete.

## 5. Human approval workflow

1. **Prepare:** create a bounded, typed proposal. Show source evidence, unknowns, recipient identity, target, channel, exact content/answers, applicable policy clauses, data disclosures, and expected effect.
2. **Validate:** deterministic checks reject unsupported claims, stale opportunities, prohibited answers, unverified capabilities, mismatched recipients, unsafe or out-of-scope content, and duplicate action history. AI self-review is not validation.
3. **Present:** disclose whether the operation is external, what data will leave Scout, which account is used, and whether it is reversible. No preselected accept control.
4. **Confirm:** require an authenticated, explicit user action bound to a proposal ID, final payload hash, recipient/target identifiers, connector and policy versions, and an expiry. Approval for one item is not batch or future approval.
5. **Preflight:** immediately before submission, re-evaluate tenant, current policy/consent, mode, connection, capability health, recipient, freshness, content hash, budget, kill switch, and idempotency.
6. **Execute and record:** only a matching unconsumed grant may reach the adapter. Persist provider receipt/outcome and audit evidence; an ambiguous response enters reconciliation.
7. **Report:** show truthful `completed`, `partially_completed`, `failed`, `blocked`, or `unknown` state. Provide a revoke/cancel path and any required recovery action.

Any edit to recipient, target, channel, attachment, or content after confirmation invalidates the approval. A human may approve an exact user-authored payload; this does not waive platform, legal, policy, evidence, or idempotency checks.

### Always stop and request a human

- A legal attestation, eligibility statement, or answer that makes a factual representation the system cannot substantiate.
- An unknown mandatory application answer, ambiguous or contradictory evidence, or any request to invent, conceal, or overstate a qualification.
- A recipient, employer, domain, account, channel, or destination that cannot be deterministically matched to the user's intended target.
- A sensitive question, new disclosure, compensation/authorization negotiation, or action outside an approved template/purpose.
- A changed target, stale evidence, unexpected provider prompt, policy conflict, capability without current verification, or ambiguous previous submission.
- A request to broaden a connector scope, action class, budget, or policy. Broader authority always needs a new affirmative approval.

The exhaustive list of confirmation-only classes beyond these minimums remains **Open** and must be accepted before runtime implementation.

## 6. Revocation and emergency stop

Revocation may originate from the user (permission, connection, policy, mode, account deletion), provider (token revoked, scope changed, security challenge), or operator (global or targeted kill switch). It is recorded as a durable versioned state transition. The user-facing command must synchronously deny new grants before acknowledging success.

On revocation:

- Mark the permission/consent version revoked and invalidate matching unconsumed grants.
- Cancel queued dispatch where possible; workers reload current authority and refuse to begin.
- Signal running work and stop at the next safe checkpoint. A non-cancellable provider call is treated as in-flight and reconciled, never followed by another action.
- Block retries and scheduled occurrences until fresh authority is obtained.
- Record completed, in-flight, cancelled, and uncertain effects separately and notify the user.
- Require new, explicit consent for reinstatement; old grants do not revive.

The emergency kill switch is independently activatable by authorized operators, cannot be disabled by agent/model/user mission logic, and has scopes at minimum: all autonomous work; tenant; provider; capability; action class; and source. Activation defaults to stopping new work, invalidating grants, and pausing affected executions. Restoration requires investigation, an authorized actor, an auditable reason, and fresh checks; it does not automatically replay paused effects.

“Immediate” means the control plane denies newly evaluated work synchronously and distributes cancellation signals without queue-delay dependence. Exact propagation and in-flight termination SLOs remain **Open** and must be measured and accepted. No distributed design can undo an already completed external effect.

## 7. Failure scenarios

| Failure | Required decision and recovery |
|---|---|
| Consent store unavailable | Deny; no cached positive authority may be used for a new side effect |
| Policy is stale or a newer version is pending review | Deny affected actions; explain the policy review requirement |
| Agreement accepted, but no action consent | Permit only operations separately allowed by policy; deny the unconsented connector/action |
| OAuth scope is broader or narrower than recorded | Quarantine capability; refresh consent/connection mapping and review |
| Recipient or final content changes after approval | Invalidate approval and require a new review |
| Kill switch activates during queueing | Prevent worker start; mark affected work paused and preserve reason |
| Provider accepted request but response was lost | Mark ambiguous; reconcile by provider receipt/idempotency support or require user review; never blind replay |
| User revokes while a non-cancellable request is in flight | Stop subsequent steps, reconcile the in-flight effect, notify user, and retain minimal audit evidence |
| Work is retried after policy update | Reload current policy and consent; old decision/grant cannot authorize the retry |
| Onboarding gate lacks authoritative state | Deny operational access; do not treat a client-side completed screen as proof |

