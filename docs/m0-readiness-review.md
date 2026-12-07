# M0 readiness review

Status: **Established** as the M0 close-out assessment, reviewed 2026-12-07 after M0.10. It records findings; it resolves none of them. Each item must be resolved, accepted as a decision, or explicitly deferred before M0 closes ([exit gate](roadmap.md#m0-exit-gate)).

**Verdict: M0 is not ready to close.** Three contradictions need a decision (C1, C3, C4), and five blockers prevent any user from completing onboarding (B1–B5).

## 1. Contradictions and inconsistencies

| ID | Finding | Evidence | Resolution needed | Status |
|---|---|---|---|---|
| C1 | M0.9 does not exist. Commits and documents go from M0.8 to M0.10 | Git history; no M0.9 reference anywhere in `docs/` | Confirm whether M0.9 was skipped, renumbered, or still pending, and its scope | **Open** |
| C2 | The M0.10 brief asks to update the roadmap, but no roadmap existed | Repository contents before M0.10 | Created [roadmap](roadmap.md) | Resolved in M0.10 |
| C3 | M0.4 establishes Cheerio, Crawlee, and Playwright as retrieval stages without a decision record. They are not in the ADR 0001 stack, yet conventions require dependency choices to be recorded as ADRs | [Discovery](architecture/discovery/README.md), ARC-110, [ADR 0001](architecture/decisions/0001-validated-application-stack.md), [conventions](architecture/conventions.md) | Accept an ADR for the M0.4 retrieval stack, or mark those tools **Proposed** | **Open** |
| C4 | M0.1 marked the onboarding order **Confirmed** with targets before geography; M0.10 reverses it and adds AI consent and persona gates | [User journeys](product/user-journeys.md), [onboarding journey](architecture/agent-experience/onboarding-journey.md) | Product owner confirms the M0.10 order supersedes M0.1. Documents now follow M0.10 | Applied in M0.10; **confirmation needed** |
| C5 | M0.1 required CV upload; M0.10 adds generated CVs. "Valid CV" did not cover a generated version | FR-003, BR-002 | BR-072 defines when a generated CV is valid | Resolved in M0.10 |
| C6 | M0.5 defined agent sessions but assigned no owning module | [Agent runtime](architecture/agent-runtime.md) | Assigned to Conversation | Resolved in M0.10 |
| C7 | Onboarding gate lists differed: BR-002 omitted the notice acknowledgements listed in M0.6 | BR-002, [policy and approval §4](architecture/trust-security/policy-and-approval.md#4-onboarding-and-access-gates) | BR-002 now lists notices, AI consent, and persona | Resolved in M0.10 |
| C8 | Language customization is requested, while launch language and localization are **Open** with English **Proposed** | [Requirements](product/requirements.md), [conventions](architecture/conventions.md) | Persona language limited to the accepted supported set; set and default remain **Open** | Partially resolved |
| C9 | FR-006 names Composio as the connection mechanism, while ADR 0011 proposes direct first-party adapters as alternative bindings | FR-006, ADR 0011 | Decide whether FR-006 is vendor-neutral | **Open** |
| C10 | "Established Velo conventions" were captured from paths on another machine (`C:\Users\PKT\...`, `D:\Projects\velo`) and cannot be re-verified from this workspace | [Conventions verification basis](architecture/conventions.md#verification-basis) | Accept the recorded conventions as Scout's own, or re-verify | **Open** (low risk) |
| C11 | Status headers lag: `system-overview`, `messaging-and-execution`, `providers-and-deployment` say "Established for M0.2", `data-and-tenancy` says "through M0.3", though later milestones extended them | Document headers | Header refresh; content is consistent | Partially resolved (`data-and-tenancy`, `messaging-and-execution` updated) |

## 2. Implementation blockers

Each blocks a mandatory onboarding gate or a release criterion. Owners are roles.

| ID | Blocker | Blocks | Owner | Source |
|---|---|---|---|---|
| B1 | AI Delegation Agreement is a draft and not professionally reviewed | Stage 9 and activation for every user | Legal, product | FR-021, M0.6 |
| B2 | DeepSeek tenant-private data-processing and cross-border review not accepted | AI consent (stage 1), CV extraction, conversation, matching explanations, drafting | Legal, security | ADR 0011 |
| B3 | UploadThing private files need a paid plan; plan and region not chosen | CV upload and storing any CV artifact, including generated CVs (stage 4) | Product, operations | ADR 0011 |
| B4 | Tile source and geocoder not selected; public OSM servers not allowed | Globe (stage 5); list path still needs a place-data source for cities and regions | Product, engineering | M0.4, M0.8 |
| B5 | Weekly reset and charge policy (BR-056, BR-057) not accepted; numeric limits absent | All autonomous work, including proactive recommendations and the first mission after activation | Product, operations | M0.5, M0.7 |
| B6 | No native job source approved | AC-010 and the MVP release gate; Discovery has nothing to show | Product, legal | M0.4 |
| B7 | OAuth client ownership and Composio commercial and retention terms unresolved | Any connected-tool action; AC-033 | Product, legal | M0.8 |
| B8 | Always-confirm action list not accepted | Autopilot runtime | Product | M0.6 |
| B9 | Retention schedule not accepted | Conversation transcripts, persona history, uploaded CVs, execution logs, deletion | Legal, security | M0.6 |
| B10 | No out-of-app notification channel | Reaching away users about interventions; not a gate, but a usability blocker for Copilot and Autopilot | Product | M0.10 |
| B11 | No test strategy, quality gates, package manager, or tooling decision | Any implementation milestone | Engineering | M0.2 |

B1, B2, B3, and B4 together mean no user can complete onboarding today, even with a full implementation.

## 3. Unresolved decisions by area

Every item below is **Open** unless marked **Proposed**. Implementations must keep each configurable and disabled until accepted.

### Product

- M0.9 scope (C1).
- Supported languages, product default language, and localization at launch.
- Whether declining AI processing consent can still reach activation (**Proposed:** no).
- Initial personality presets (**Proposed:** `direct`, `warm`, `analytical`), avatar catalog and style (**Proposed:** non-photorealistic), name length.
- Activation sequence content (**Proposed**) and first mission after activation.
- Closed intent registry contents.
- Proactive frequency caps, quiet hours, digests; intervention expiry and reminders.
- Out-of-app notification channels and providers.
- Mission priority order (M0.5 **Proposed**), mission creation UX, eligible event types.
- Always-confirm actions; initial native sources; external search fallbacks; first connector (**Proposed:** send-only email).
- Weekly reset (BR-056 **Proposed**), waiting-time accounting (BR-057 **Proposed**), fault credits (BR-058 **Proposed**), commercial use (BR-063, BR-064 **Proposed**), downgrade (BR-065 **Proposed**).
- Entitlement values other than the five-hour ceiling.
- Policy and agreement rendering and word-count rules (**Proposed**).
- Accessibility, browser-support, and geographic coverage targets, including the accent-color contrast target.

### Legal and compliance

- Agreement review (B1); AI processing notice text; DeepSeek data-processing (B2).
- Disclosure of AI assistance to recipients of user communications.
- Special-category data handling (**Proposed:** no inference).
- LinkedIn partner eligibility and automation terms; per-source compliance approvals.
- Retention periods, legal holds, jurisdictional notice duties, breach-notice process.

### Security and operations

- Grant TTLs, kill-switch propagation objectives, incident severity and response objectives, on-call ownership.
- Malware scanning provider; Daytona isolation (disabled).
- OAuth client ownership, restricted-scope assessment, Microsoft publisher verification.
- Every numeric token, cost, rate, concurrency, retry, runtime, freshness, and threshold value; global spending cap; degradation boundaries (**Proposed**).
- Database row-level security (**Proposed**).

### Engineering

- Physical source layout (**Proposed** `src/modules/<feature>/`).
- Test levels and quality gates (**Proposed** risk-based order); package manager; CI.
- Embedding model, dimensions, and index parameters.
- Tile source, geocoder, boundary dataset (B4); UploadThing plan, region, signed URL lifetime (B3).
- Spatial extension (PostGIS requires a decision).

## 4. Recommended order to close M0

1. Decide C1 (M0.9) and C3 (M0.4 retrieval-stack ADR); confirm C4.
2. Assign owners to B1–B4 and start the legal reviews (B1, B2), which have the longest lead time.
3. Accept the product decisions that gate slice 1: languages, AI-consent decline behavior, presets, avatar catalog, tile and place-data source, storage plan and region.
4. Accept B11 (tooling and test strategy) as part of the M1 request.
5. Defer everything needed only by slices 2–5, with capabilities disabled, and record the deferral in the roadmap.
