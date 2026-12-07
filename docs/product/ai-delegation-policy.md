# AI delegation policy requirement

Status: **Confirmed requirement**. Measurement defaults marked **Proposed**.

## Purpose

Every user must own a comprehensive, versioned delegation policy that translates their goals, evidence, preferences, risk tolerance, and consent into enforceable rules for Scout. The policy is both human-readable and machine-enforceable.

The user-facing legal-form draft is maintained separately in the [AI Delegation Agreement draft](ai-delegation-agreement-draft.md). That draft is not approved legal text and must not be used as live terms until professional review and product approval. The policy remains a machine-enforceable, tenant-owned artifact; accepting an agreement does not itself grant a connector scope or action permission.

The policy is generated during onboarding after profile, CV, target, geographic, connection, and template context is available. Onboarding is incomplete until the user reviews and explicitly approves it.

## Minimum artifact

- At least ten rendered pages in the canonical export.
- A human-readable document and a structured policy representation share one version identifier.
- Approval records user, version, timestamp, policy hash, and the material sections acknowledged.
- Every autonomous task records the policy version evaluated.

**Proposed measurement:** canonical A4 or US Letter PDF, 11-point readable type, normal margins, and at least 4,000 substantive words excluding title page, table of contents, and audit appendix. The ten-page minimum is confirmed; these rendering and word-count rules require acceptance.

## Required sections

1. User identity and professional evidence boundary.
2. Career goals, target roles, seniority, industries, and exclusions.
3. Geographic, remote, hybrid, travel, relocation, and work-authorization constraints.
4. Compensation expectations and disclosure rules.
5. Opportunity scoring, disqualifiers, and source-verification requirements.
6. CV selection, tailoring limits, and prohibition on invented claims.
7. Communication voice, templates, recipients, channels, timing, and follow-up limits.
8. Application permissions, permitted answers, blocked questions, and escalation triggers.
9. Connected-tool inventory, read scopes, action scopes, and revocation behavior.
10. Discovery, Copilot, and Autopilot authority matrix.
11. Sensitive-data, privacy, retention, and redaction rules.
12. Platform, legal, ethical, and anti-abuse constraints.
13. Weekly execution budget, cost controls, prioritization, and exhaustion behavior.
14. Durable execution, retry, duplicate prevention, cancellation, and incident handling.
15. Required confirmations and non-delegable decisions.
16. Logging, explanations, periodic review, amendment, and revocation.

## Approval rules

- A summary is not a substitute for the full policy.
- Approval must be an affirmative action after the full artifact is available to review and export.
- Approval of the policy does not connect a tool or grant an action scope; those consents are separate.
- A user may approve Discovery or Copilot while withholding all Autopilot action classes.
- Scout must explain any blocked or escalated action by citing the applicable policy rule.

## Change control

Material changes create a new version. They never mutate an approved version in place. Profile corrections, new target classes, new tools, broader connector scopes, new template purposes, mode elevation, or new external action classes require impact analysis and may require re-approval.

Emergency narrowing, pausing, or revocation is immediate. Broader authority always requires affirmative approval.

## Non-delegable baseline

Scout must pause for the user when information is unknown or sensitive, an answer would create a legal attestation, a claim lacks evidence, an opportunity appears deceptive, a platform capability is unverified, an action conflicts with the policy, or a limit would be exceeded.

The exact list of always-confirm actions is **Open** and must be accepted before implementation.

## Trust and access gate

Operational workspace activation requires completion of the mandatory onboarding gates, approval of the current user-specific policy version, acceptance of the current professionally reviewed agreement version, and separate consent for any connector or action scope. The onboarding flow needed to construct and review these items is not itself operational access. A user who declines or withdraws agreement acceptance cannot enter the operational workspace; connected-tool permissions remain independently revocable.

