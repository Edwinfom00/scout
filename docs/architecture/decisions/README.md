# Architectural decision records

Status: **Established process**.

## Accepted decisions

- [0001: Validated application stack](0001-validated-application-stack.md)
- [0002: Modular monolith and runtime boundaries](0002-modular-monolith-and-runtime-boundaries.md)
- [0003: Persistent agent identity and tenant isolation](0003-persistent-agent-identity-and-tenant-isolation.md)
- [0004: Durable events, execution, and realtime delivery](0004-durable-events-execution-and-realtime.md)
- [0005: Deterministic centralized authority enforcement](0005-deterministic-centralized-authority-enforcement.md)
- [0006: Provider ports and deployment topology](0006-provider-ports-and-deployment-topology.md)
- [0007: Persistent intelligence and context compilation](0007-persistent-intelligence-and-context-compilation.md)
- [0008: Persistent agent runtime and mission execution](0008-persistent-agent-runtime-and-missions.md)
- [0009: Trust, permissions, and security recovery](0009-trust-permissions-and-security-recovery.md)
- [0010: Economics, quotas, and resource governance](0010-economics-quotas-and-resource-governance.md)
- [0011: Provider-agnostic integration architecture](0011-provider-agnostic-integration-architecture.md)
- [0012: Agent identity, persona, and experience boundaries](0012-agent-identity-persona-and-experience.md)
- [0014: UI styling and component foundation](0014-ui-styling-and-component-foundation.md)
- [0015: Avatar rendering library](0015-avatar-rendering-library.md)
- [0016: Better Auth server and social sign-in](0016-better-auth-server-and-social-sign-in.md)
- [0017: Email OTP sign-in](0017-email-otp-sign-in.md)
- [0018: Password sign-in and password recovery](0018-password-sign-in-and-recovery.md)
- [0019: Email templates and preview](0019-email-templates-and-preview.md)
- [0020: Authentication UI and form foundation](0020-authentication-ui-and-forms.md)
- [0021: Interface localization and theme preference](0021-interface-localization-and-theme.md)
- [0022: Resend delivery for authentication codes](0022-resend-delivery-for-authentication-codes.md)
- [0023: Legal agreement consent records and access gates](0023-legal-agreement-consent-and-gates.md)
- [0024: Container image and Dokploy delivery](0024-container-image-and-dokploy-delivery.md)
- [0025: Onboarding shell and the base notice stage](0025-onboarding-shell-and-base-notice-stage.md)
- [0026: AI processing consent stage](0026-ai-processing-consent-stage.md)
- [0027: Agent persona stage](0027-agent-persona-stage.md)
- [0028: Professional profile stage](0028-professional-profile-stage.md)
- [0029: Assistant AI center](0029-assistant-ai-center.md)
- [0030: CV import and optional profile sections](0030-cv-import-and-optional-profile-sections.md)
- [0031: Trigger.dev setup and durable dispatch port](0031-trigger-dev-setup-and-dispatch-port.md)
- [0032: UploadThing setup and file storage port](0032-uploadthing-setup-and-file-storage-port.md)
- [0033: Validated resume stage backend (master resume engine)](0033-validated-resume-stage-backend.md)
- [0034: Resume design and PDF layout engine](0034-resume-design-and-pdf-layout-engine.md)
- [0035: Validated resume stage screen and independent Trigger.dev deploys](0035-validated-resume-stage-screen.md)
- [0036: Public resume PDF storage](0036-public-resume-pdf-storage.md)
- [0037: Geographic targeting stage backend](0037-geographic-targeting-stage-backend.md)
- [0038: Geographic targeting stage screen and globe](0038-geographic-targeting-stage-screen.md)
- [0039: Career objectives stage](0039-career-objectives-stage.md)
- [0040: Composio setup and connection hook](0040-composio-setup-and-connection-hook.md)
- [0041: Tool connections stage](0041-tool-connections-stage.md)
- [0042: Autonomy boundaries and communication templates](0042-autonomy-boundaries-and-templates.md)
- [0043: Delegation policy generation and approval](0043-delegation-policy-generation-and-approval.md)
- [0044: Onboarding stage 9, the AI Delegation Agreement](0044-agreement-stage.md)
- [0045: Onboarding stage 10, readiness and agent activation](0045-readiness-and-agent-activation.md)
- [0046: Interim workspace overview, profile sidebar and activity feed](0046-interim-workspace-overview.md)
- [0047: Workspace settings, account photo and cover image](0047-workspace-settings-and-account-media.md)
- [0048: Discovery and matching foundation](0048-discovery-and-matching-foundation.md)
- [0049: Opportunities feed and discovery interface](0049-opportunities-interface.md)

## Proposed decisions

- [0013: Discovery retrieval stage bindings](0013-discovery-retrieval-stage-bindings.md) (records the M0.4 library bindings; see the [M0 readiness review](../../m0-readiness-review.md) C3)

Create a record when a choice changes module boundaries, data ownership, public contracts, security, runtime, dependencies, deployment, or operations.

## Naming

Use `NNNN-short-kebab-case-title.md`, starting with `0001`.

## Required sections

```md
# NNNN: Decision title

Status: Proposed | Accepted | Superseded | Rejected
Date: YYYY-MM-DD

## Context

## Decision

## Consequences

## Alternatives considered

## Verification
```

Only an **Accepted** record establishes a decision. A superseded record links to its replacement; history is not rewritten.

