# 0004: Durable events, execution, and realtime delivery

Status: **Accepted**
Date: 2026-12-07

## Context

Scout must survive browser and worker interruption, prevent duplicate effects, expose progress, and respond to revocation. Trigger.dev is the validated durable-work platform, but vendor run history alone cannot own Scout's business checkpoints, authority, budget, or action history. Module follow-up work also needs reliable event publication without requiring an additional broker.

## Decision

Persist business state and a versioned event to a PostgreSQL transactional outbox in one commit. Dispatch events and durable steps through Trigger.dev with at-least-once delivery; consumers use inbox receipts and domain idempotency.

The Execution module owns durable executions, ordered steps, checkpoints, retry classification, cancellation, action-history claims, and terminal outcomes. Every run reloads state and authority from Scout storage. External effects use deterministic idempotency keys and reconciliation; ambiguous results are not blindly repeated.

Use Server-Sent Events for initial server-to-client progress projections, with cursor replay and polling fallback. HTTPS remains the command channel. Realtime messages project committed durable state and never grant authority or become the system of record.

## Consequences

- Database commit and event publication cannot diverge.
- Duplicate and delayed delivery are expected and tested.
- Trigger.dev can be unavailable temporarily without losing pending intent, and its history can be lost without losing business truth.
- Realtime disconnection does not interrupt durable work.
- Consumers must version events, handle ordering gaps, and retain compatible checkpoint readers across rollout.
- SSE is sufficient for current one-way status needs; bidirectional sockets require a later decision if product needs emerge.

## Alternatives considered

- Direct fire-and-forget Trigger.dev invocation inside a business transaction: rejected because dispatch and commit can diverge.
- Trigger.dev run history as execution storage: rejected because it does not own Scout's domain authority and recovery contract.
- Exactly-once messaging: rejected as an unrealistic infrastructure guarantee; at-least-once plus idempotency provides the required outcome.
- WebSockets initially: rejected because current client communication is server-to-client progress and revocation projection, with commands already served by HTTPS.
- Polling only: rejected as the primary experience, but retained as a correctness-preserving fallback.

## Verification

The [messaging and execution specification](../messaging-and-execution.md) defines envelopes, lifecycle, idempotency, realtime, and failure handling. Architecture criteria ARC-030 through ARC-036 define recovery and duplication tests. No Trigger.dev project, task, or message infrastructure is created by this decision.
