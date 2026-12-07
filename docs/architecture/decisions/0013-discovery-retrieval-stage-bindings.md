# 0013: Discovery retrieval stage bindings

Status: **Proposed**
Date: 2026-12-07

## Context

M0.4 established a cost-ordered retrieval ladder for the Global Discovery Engine: reuse, native structured retrieval, JSON-LD, static HTML parsing, bounded crawling, browser rendering, AI extraction, and approved external search. The M0.4 documents name Cheerio, Crawlee, and Playwright as the libraries for the static-parse, crawl, and render stages, and ARC-110 cites them. M0.4 also states that library activation is **Open** and that the documents do not authorize installing Playwright or Crawlee.

No decision record covers these libraries, and they are not in the [ADR 0001](0001-validated-application-stack.md) stack. The conventions require dependency choices to be recorded as decision records. The M0 audit recorded this as contradiction C3.

## Decision

Proposed, not accepted:

- The retrieval **stages** and their order are established by M0.4 and are independent of any library.
- Bind the stages to these libraries when discovery implementation is authorized:

| Stage | Proposed binding | Constraint |
|---|---|---|
| Static HTML parsing | Cheerio | Parses already-fetched HTML only; no network access of its own |
| Bounded crawl | Crawlee | Static handlers only; registered origins and paths; no automatic escalation to browser rendering |
| Browser rendering | Playwright | Isolated short-lived contexts; no user session; approved dynamic sources only; disabled until the isolation and resource policy for browser workers is accepted |

- Until this record is accepted, ARC-110 is satisfied by the stage order with whatever bindings are accepted; no implementation may install these libraries on the strength of M0.4 alone.

## Consequences

- Accepting this record adds three GDE-only dependencies. They never run in the interactive application boundary or receive tenant data.
- Rejecting it leaves the stages in place and requires another binding decision before the affected stages can be enabled.
- Browser rendering remains disabled after acceptance until its worker isolation, egress, and resource limits are accepted; the threat model treats browser automation as a capability that stays disabled until isolated.

## Alternatives considered

- Leave the libraries implied by M0.4: rejected because it turns proposals into conventions without a record.
- Remove library names from M0.4: rejected because the names carry useful design intent; marking them Proposed is sufficient.
- Use a hosted scraping or browser service: not evaluated; it would be a provider and need an M0.8-style verification record.

## Verification

Acceptance requires a product and engineering decision and current verification of each library's license, maintenance status, and version. No library is installed or configured by this record.
