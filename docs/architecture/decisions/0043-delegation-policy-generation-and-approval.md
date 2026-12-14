# 0043: Delegation policy generation and approval

Status: **Accepted**
Date: 2026-12-14

## Context

[ADR 0042](0042-autonomy-boundaries-and-templates.md) recorded the mode, action-class, and template boundaries but left stage 8 in progress: FR-016, AC-005, and the [onboarding journey](../agent-experience/onboarding-journey.md#7-stage-8-autonomy-boundaries) require a generated, individualized delegation policy of at least ten rendered pages, shown in full with export, and approved by exact version and hash. On 2026-12-14 the user asked to move on to the next onboarding step with a polished screen. Stage 9 cannot unlock until stage 8 is complete, so this slice builds the policy and its approval.

## Decision

| Concern | Choice |
|---|---|
| Owner | The Delegation module owns policy versions and approvals, as listed in [domain modules](../domain-modules.md). It still imports no other module. It defines a `PolicyContext` contract; Onboarding builds it from the confirmed profile, the approved resume gate, career objectives, the geographic target, tool connection decisions, reviewed templates, and the AI processing decision. No persona field is part of the context |
| Structure | A deterministic `PolicyStructure` (schema `1`, generator `2`, language `en` or `fr`) holds the context, the current mode, every action class as granted, withheld, or not eligible with its ceiling and pinned connection record, the unavailable action classes, the fixed action rules, and the five-hour weekly execution ceiling from FR-017. Its canonical SHA-256 is the input fingerprint |
| Document | A deterministic generator writes the sixteen required sections from the [delegation policy requirement](../../product/ai-delegation-policy.md) with a preamble, facts, tables, and numbered rules (`10.2`) that Scout can cite. Capabilities that do not exist (application submission, calendar scheduling, tailored resumes, budget metering, retention schedule, the always-confirm catalog) are stated as unavailable and kept off. No AI model writes the policy |
| Rendering | The resume PDF engine moves to `src/lib/pdf/` as shared code. The policy renders on A4 with 11-point body text, 72-point margins, a title page, contents, an audit record, and page footers. Generation is refused below ten pages. The generated text is about 5,000 words even with minimal inputs. The rule wording of DEC-031 stays **Proposed** |
| Records | Migration `0024` adds append-only `delegation_policy_version` (structure, document, input and content hashes, page and word counts, a check for at least ten pages) and `delegation_policy_approval` (version, content hash, acknowledged sections). Migration `0025` refuses `UPDATE` on both. Rows are deleted with the user |
| Versions | Generation is idempotent: when the input fingerprint equals the latest version's, no version is added. Any change to an input makes the latest version `outdated`. Approved versions are never changed |
| Approval | The approval names the version ID and content hash, and acknowledges the communication, connected tools, authority matrix, and required confirmations sections. The server refuses unknown, outdated, hash-mismatched, or incompletely acknowledged approvals with stable codes. Approval connects no tool, grants no action, and does not accept the agreement |
| Stage state | `policy_approved` (boundaries set and the current version approved) completes stage 8. When a user's earlier approval no longer matches, the stage is `invalidated` until a new version is approved. The agreement stage remains unavailable (DEC-036 and the agreement review) |
| Export | `GET /api/delegation/policies/[versionId]` renders the stored version for its signed-in owner as a PDF download, with `private, no-store` caching |
| Screen | Stage 8 gains a fourth section: a locked outline until the boundaries are set, a generation panel listing the inputs and the sixteen sections, and then a compact status card with review, read, regenerate, and continue actions. Reading and approval live on their own page, `/onboarding/policy`, which redirects to `/onboarding` while no version exists. That page has a back link, a reader with a contents rail, per-section read tracking, a progress bar, styled facts, tables, and numbered rules, the PDF download, an outdated banner, the approval checklist with jump links to each key section, and an approval receipt. English and French interface text and policy text; when the policy's language differs from the app language, the review page offers to write it in the current language |
| Events | Best-effort structured logs for `delegation.policy_generated` and `delegation.policy_approved`, without policy content |

## Consequences

- AC-005 is met in the application: the user can review, export, and approve a versioned policy whose canonical rendering exceeds ten pages. It is unverified against a migrated database and a signed-in browser.
- The policy is written in English or French, taken from the app locale of the generation request, never from the agent persona. Both languages share the same rules and rule numbers. Status compares inputs in the latest version's language, so switching the app language does not invalidate an approval; writing the policy in the other language creates a new version that needs approval. Generator `2` replaced generator `1` when French was added, so version 1 policies become outdated.
- Some rule values are conservative defaults inside the generated text (one first contact per organization per role, sending hours 08:00 to 19:00, one follow-up after five working days). They narrow authority and nothing executes them yet. They must be confirmed when the communication runtime is built.
- Changing an earlier onboarding record after approval invalidates stage 8, which becomes the current stage again.
- DEC-031, DEC-033, DEC-060, and DEC-080 are unchanged.

## Alternatives considered

- **AI-written policy.** Rejected: the policy must be reproducible from records, hashable, and free of unsupported statements. A deterministic generator meets this without inference cost or consent dependency.
- **Store only the structure and render text on demand.** Rejected: an approved version's text must not change when the generator changes.
- **Require scrolling through every section before approval.** Rejected: reading progress is shown, but approval relies on explicit acknowledgements, not scroll tracking.
- **Keep the PDF engine inside the resume module.** Rejected: modules must not import each other's internals, and the engine has no resume knowledge.

## Verification

`policy-service.test.ts` covers the sixteen ordered sections, numbered rules, the ten-page minimum and word count on a rendered PDF, determinism, outdated detection, idempotent generation, refusal before boundaries are set, refusal below the page minimum, store failure, approval with every acknowledgement, and denial for missing acknowledgements, hash mismatch, outdated versions, unknown versions, and malformed input. It also covers owner-only file access. `autonomy-policy-stage.test.ts` covers the context mapping and stage states. `onboarding-progress.test.ts` covers completion and invalidation. Boundary tests cover session and stage gates on generation and approval, owner checks on the file route, and the absence of persona in the policy context. `npm run lint`, `npm run typecheck`, `npm run test` (931 tests), and `npm run build` pass. Migrations `0024` and `0025` are generated and not applied.
