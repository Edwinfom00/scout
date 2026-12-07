# M0 readiness review

Status: **Established** as the final M0 audit, completed 2026-12-07 after M0.10. Unresolved decisions are tracked in the [decision register](decision-register.md); milestone gates are in the [roadmap](roadmap.md).

## Verdict

- **M0 is not closed.** Three M0 exit gates remain: M0.9 (DEC-001), confirmation of two product contradictions (DEC-002, DEC-003), and named owners for M1 and M2 decisions.
- **M1 is not ready to start, but nothing external blocks it.** Its ten entry decisions (DEC-010 to DEC-019) are engineering, operations, and identity choices. None needs legal review. M1 is scoped to exclude every capability blocked by B1–B11.
- **M2 (onboarding) has the longest lead time.** It needs agreement review, the DeepSeek data-processing review, a private storage plan, and a tile source (B1–B4). Starting the legal reviews now keeps them off M2's critical path.

## 1. Scope and method

The audit read every document under `docs/`, all ADRs, `AGENTS.md`, and the root `README.md`, and checked:

- identifier uniqueness across FR, QR, BR, AC, ARC, SEC, ECO, INT, and AXP criteria (no duplicates found);
- status headers, cross-document links and anchors (zero broken after fixes);
- every named module, service, event, and realtime topic against its owner;
- inherited conventions against a local Velo checkout at commit `24efcd0`;
- MapLibre globe support against the MapLibre roadmap and GL JS v5.0.0 release (M0.10).

## 2. Findings

| ID | Finding | Resolution | Status |
|---|---|---|---|
| C1 | No M0.9 exists in any document, branch, or commit | DEC-001 | **Open** |
| C2 | No roadmap existed | [Roadmap](roadmap.md) created in M0.10; rewritten as a gated tracker in this audit | Resolved |
| C3 | M0.4 names Cheerio, Crawlee, Playwright as established stages without a decision record or ADR 0001 coverage | [ADR 0013](architecture/decisions/0013-discovery-retrieval-stage-bindings.md) records them as **Proposed**; ARC-110 and indexes now name stages, not libraries; DEC-041 | Resolved (decision tracked) |
| C4 | M0.10 changed the M0.1 onboarding order marked Confirmed | Documents follow M0.10; confirmation tracked | **Open** (DEC-002) |
| C5 | "Valid CV" did not cover generated CVs | BR-072 | Resolved |
| C6 | Agent sessions had no owning module | Conversation | Resolved |
| C7 | BR-002 omitted notice acknowledgements listed in M0.6 | BR-002 amended | Resolved |
| C8 | Language customization versus open launch language | Persona language limited to an accepted set; DEC-027 | Resolved (decision tracked) |
| C9 | FR-006 names Composio while ADR 0011 allows direct adapters | DEC-003 | **Open** |
| C10 | Velo conventions were captured on another machine | Re-verified against local Velo `24efcd0`; all nine conventions confirmed ([conventions](architecture/conventions.md#verification-basis)) | Resolved |
| C11 | Status headers lagged later milestones | System overview, messaging, providers, tenancy headers updated | Resolved |
| C12 | SEC-004 and ARC-181 omitted AI processing consent from the distinct records | Both amended | Resolved |
| C13 | Retention table and account-deletion inventory omitted M0.10 data (persona, conversation, notifications, recommendations, onboarding progress, AI consent) | [Data lifecycle](architecture/trust-security/data-lifecycle-and-incident-response.md) amended | Resolved |
| C14 | Integration enforcement point and permission matrix for private inference did not require AI processing consent | [External actions](architecture/integrations/external-actions-and-documents.md) amended | Resolved |
| C15 | M0.4 discovery reservation used `shared-public` / `tenant-private`; M0.7 defines seven cost scopes | M0.4 contract now uses M0.7 scope keys with a mapping note | Resolved |
| C16 | M0.10 work had no cost scope and no degradation behavior | [Attribution](architecture/economics/attribution-and-observability.md) and [degradation](architecture/economics/cost-controls-and-degradation.md) amended | Resolved |
| C17 | Only 11 events were named, while notifications, presence, invalidation, and deletion consume execution, intervention, consent, policy, connection, kill-switch, suspension, memory, recommendation, and deletion facts | [Event catalog](architecture/messaging-and-execution.md#event-catalog) added; missing names marked Proposed (DEC-019) | Resolved (names tracked) |
| C18 | Messaging named `CapabilityRegistry` and `CostGuard` services that later milestones split across modules | Service-to-module mapping added | Resolved |
| C19 | The M0.10 `Recommendation` record had no owner | Matching owns it; Notifications owns the inbox entry | Resolved |
| C20 | Realtime topics were listed inconsistently; budget and opportunity topics unnamed | Realtime topic catalog added; two names Proposed (DEC-019) | Resolved (names tracked) |
| C21 | Provider port table lacked map tiles and place data, notification channels, and the direct-adapter alternative | [Providers and deployment](architecture/providers-and-deployment.md) amended | Resolved |
| C22 | Agent lifecycle activated on "onboarding and policy approval", not full readiness | Now "every onboarding gate proven by ReadinessService" | Resolved |
| C23 | Agreement draft review checklist did not cover M0.10 consent, generated CVs, persona, or AI-assistance disclosure | Checklist item added; no legal text drafted | Resolved |
| C24 | Sign-in methods and launch jurisdictions were never decided or tracked | DEC-017, DEC-022 | Resolved (decisions tracked) |
| C25 | Open questions were scattered across conventions, area documents, and this review with no single tracker | [Decision register](decision-register.md); conventions points to it | Resolved |

## 3. Verification by area

| Area | Checked | Result |
|---|---|---|
| Cross-module contracts | Module table, public contracts, dependency directions, event producers and consumers | Consistent after C6, C17–C19; GDE has no PAR dependency; Foundation modules hold no tenant identity |
| Milestone dependencies | Each milestone's references to earlier ones | Consistent; M0.9 gap only |
| Security invariants | Deny by default, separate consents, exact-scope grants, untrusted content, revocation, deletion | Consistent after C12–C14; persona and conversation add no authority path |
| Persistent intelligence | Memory types, provenance, invalidation, conversation-derived learning, transparency view | Consistent; conversation preferences enter as proposals, matching M0.3 |
| Agent personalization | Persona excluded from all decision services; closed catalogs; injection handling | Consistent; metamorphic tests are M2 gates |
| Realtime | SSE as projection only, cursor replay, tenant filtering, topics | Consistent after C20 |
| Cost controls | Two economies, reservations, scopes, degradation, entitlements | Consistent after C15, C16; conversation is interactive, proactive work is autonomous |

## 4. Confirmed decisions preserved

No audit change altered a Confirmed product decision: the five-hour weekly ceiling, mandatory onboarding gates, separate agreement and policy, the ten-page policy, the three modes and their authority, native-first discovery, the shared index without private data, LinkedIn disabled, Daytona optional, free-first, no fabricated claims, the ADR 0001 stack, and every M0.10 brief item are unchanged. The only amendment to a Confirmed item is the M0.10 onboarding order, which came from the M0.10 brief and awaits explicit confirmation (DEC-002).

## 5. Remaining blockers

| ID | Blocker | Blocks | Decision |
|---|---|---|---|
| B1 | AI Delegation Agreement not professionally reviewed | M2 activation for every user | DEC-020 |
| B2 | DeepSeek tenant-private processing not accepted | M2 AI consent, extraction, conversation | DEC-021, DEC-022 |
| B3 | No private storage plan or region | M2 CV storage | DEC-024 |
| B4 | No tile source, geocoder, or boundary data | M2 globe and place search | DEC-026 |
| B5 | Reset and charge policy not accepted; no numeric limits | M3 autonomous missions | DEC-043 to DEC-046 |
| B6 | No approved native job source | M3 and the MVP release gate | DEC-040 |
| B7 | OAuth client ownership and Composio terms unresolved | M4 connected actions | DEC-061, DEC-062 |
| B8 | Always-confirm list not accepted | M5 Autopilot | DEC-080 |
| B9 | Retention schedule not accepted | M2 storage of personal data | DEC-033 |
| B10 | No out-of-app notification channel | M4 usability for away users | DEC-066 |
| B11 | No tooling, version, test, CI, hosting, or sign-in decisions | M1 | DEC-010 to DEC-019 |

## 6. Next steps

1. Resolve DEC-001 to DEC-003 and name owners for M1 and M2 decisions to close M0.
2. Accept DEC-010 to DEC-019 and request M1.
3. Start DEC-020, DEC-021, and DEC-022 legal reviews in parallel with M1.
