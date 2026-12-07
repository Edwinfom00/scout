# Cost attribution and observability

Status: **Established for M0.7 documentation contracts**, except items marked **Proposed** or **Open**. Efficiency targets and alert thresholds remain **Open** until baselines are measured.

## 1. Cost scopes

Every unit of work carries exactly one cost scope, fixed before execution (M0.4 invariant 3).

| Scope | Examples | Ledger | Weekly time | Tenant envelope | Global cap |
|---|---|---|---|---|---|
| `shared_platform` | Hosting baseline, database baseline, durable-execution baseline, monitoring | shared | No | No | Yes |
| `shared_discovery` | GDE retrieval, extraction, deduplication, freshness refresh, public embeddings, public cache | shared | No | No | Yes |
| `shared_procedural` | Platform skill evaluation and releases | shared | No | No | Yes |
| `tenant_autonomous` | PAR mission units, private inference inside missions, connected-tool actions | tenant | Yes | Yes | Yes |
| `tenant_interactive` | Copilot drafting, Discovery ranking for one user, CV extraction, user-requested recompute | tenant | No | Yes | Yes |
| `tenant_storage` | CV artifacts, private memory, private embeddings, private cache | tenant | No | Yes | Yes |
| `operator` | Backfills, migrations, re-embedding after model change, incident reprocessing | operator | No | No | Yes |

M0.10 work is attributed as follows: conversation turns, onboarding conversational capture, CV extraction, and generated-CV wording proposals are `tenant_interactive`; proactive recommendation generation and background work started from a conversation are `tenant_autonomous`; persona versions, conversation records, and notifications at rest are `tenant_storage`. In-app notification delivery and presence projection are `shared_platform` baseline. Out-of-app notification delivery has no accepted channel; its scope is decided with the channel.

## 2. Attribution rules

1. **Shared stays shared.** Shared work is never charged to a tenant, even when a tenant request triggered it, for example a pre-action primary-source refresh (BR-011). The shared ledger records no tenant identity.
2. **Demand is rate-limited, not billed.** Tenant-triggered shared requests count against a per-tenant request-rate limit. The count lives in the tenant scope; the cost stays shared.
3. **Reuse is free to the tenant.** Reading a shared artifact or canonical opportunity charges the tenant nothing. A private cache hit records an avoided-cost estimate for observability only.
4. **Operator work is never the user's cost.** Reprocessing caused by Scout's own version, model, or migration changes uses the operator scope and never consumes weekly time or tenant envelope.
5. **User-caused private recompute** after a correction is charged to `tenant_interactive`, unless it runs inside an autonomous mission unit, in which case it is `tenant_autonomous`.
6. **Deletion is never charged** and never blocked by exhaustion.
7. **Faults.** Time lost to a Scout-attributable fault is credited under the **Proposed** BR-058 rule; the replacement work is charged normally.
8. **Amortized shared cost** per active tenant is computed only as an aggregate statistic for unit economics, never as a per-tenant charge.

## 3. Cost-per-mission record

Each execution has a rebuildable projection derived from usage segments and ledger entries.

```text
MissionCostSummary {
  executionId
  missionId
  missionVersion
  missionKind
  skillVersions[]
  outcome
  chargedSeconds
  segmentSeconds: { byClass }
  tokens: { input, cachedInput, output }
  modelCalls
  providerCalls: { byCapabilityClass }
  attempts
  escalations: { byStage }
  cache: { hits, misses, avoidedCostEstimate }
  money: { actual?, estimated?, completeness: complete | estimated | unknown }
  priceBookVersions[]
  reservationAccuracy: { reserved, settled, released, overrun }
  suspensions[]
}
```

Missing prices are reported as `unknown`, never as zero. The summary is a tenant-private projection; its money fields are restricted to operators.

## 4. Metrics

| Metric | Definition | Guard |
|---|---|---|
| Cost per execution | Settled money by mission kind, skill version, and outcome | Separate `estimated` and `unknown` from measured |
| Cost per accepted outcome | Money / accepted outcomes such as approved drafts, submitted actions, or verified matches | Partial and failed outcomes reported separately |
| Charged seconds per execution | Weekly time charged by mission kind | Compare under one charge policy version |
| No-op run share | Executions completed without inference / executions | Must not hide skipped required checks |
| Inference avoidance rate | Units served by reuse levels 1–5 / units | Per skill version |
| Cache hit ratio and avoided cost | Hits / lookups; summed avoided estimates | Avoided cost is an estimate |
| Reservation accuracy | Settled / reserved per dimension | Overrun count must be zero |
| Shared versus personal share | Shared ledger spend / total spend | Per period |
| Shared cost per canonical opportunity | From M0.4 | Duplicates not counted |
| Quota exhaustion rate | Tenants reaching the weekly ceiling / active tenants | Informs product decisions, never raises the ceiling automatically |
| Degradation time | Time spent at each level per scope | Level changes audited |
| Global cap headroom | Remaining cap / cap | Drives thresholds |

**Dimension rules.** Metric labels use low-cardinality fields: mission kind, skill key and version, capability class, provider, cost scope, outcome, and degradation level. Tenant IDs, opportunity IDs, queries, and content are never metric labels. Tenant-level drill-down lives in a restricted operations store with access auditing and retention under the M0.6 policy.

## 5. Audiences

| Audience | Sees | Never sees |
|---|---|---|
| User | Time used and remaining per period, per-mission time, blocked reasons, reset time when accepted, capability-limited notices | Money, tokens, provider budgets, other tenants |
| Operator | Aggregates, provider spend, global cap, degradation state, overrun incidents | Private content |
| Restricted operations | Tenant-level usage for abuse or incident investigation, audited | Credentials or raw private content |
| Product and finance | Aggregate unit economics and exhaustion rates | Tenant-identifiable data |

Enforcement uses the ledger, never metrics. A lagging metrics pipeline cannot admit or deny work.
