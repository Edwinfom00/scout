# Provider capability matrix

Status: **Established as M0.8 verification evidence**. Provider facts below were read from primary provider documentation on **2026-12-07**. They are evidence for future `ProviderVerificationRecord`s, not accepted records. Vendor terms, prices, and limits change. Re-verify before enablement and on every review trigger ([verification record](adapter-contracts-and-discovery.md#5-verification-record)).

Legend for the **Scout state** column:

- **Validated direction**: selected by [ADR 0001](../decisions/0001-validated-application-stack.md); not yet enabled.
- **Candidate**: a capability that may be proposed after its blockers are resolved.
- **Disabled**: not offered; requires a new decision or verification record.

## Summary

| Provider | Role | Free-tier fit for Scout | Principal blocker before enablement | Scout state |
|---|---|---|---|---|
| Composio | Connected-tool broker for Gmail and Outlook | Free plan: 10,000 tool calls/month; no zero data retention | Multi-tenant commercial terms, data retention, OAuth client ownership | Validated direction |
| Gmail (via Composio) | Email send; email read is a separate capability | Standard Tier never charges | `gmail.send` is a sensitive scope; all read scopes are restricted and need an annual security assessment | Send: candidate. Read: disabled |
| Outlook (via Composio) | Email send; email read is a separate capability | No usage charge identified for delegated mail | Tenant consent policies may require a verified publisher | Send: candidate. Read: disabled |
| LinkedIn | None in MVP | Not applicable | No self-serve permission supports job discovery, full profile import, applying, or messaging | Disabled |
| UploadThing | Private CV and document storage | **Free plan has no private files** | A paid plan with private access control and a chosen region | Validated direction; blocked on plan |
| DeepSeek | Model inference | Prepaid; no free tier relied upon | Data-processing and cross-border review before tenant-private input | Public-data inference: validated direction. Private inference: blocked |
| Trigger.dev | Durable execution | Free: $5/month credits, 20 production concurrency, 10 schedules, 1-day logs | Plan selection; payload minimization | Validated direction |
| MapLibre | Map rendering in the browser | Library has no usage fee | Tile and geocoding sources are separate providers with their own policies | Validated direction (library only) |
| Daytona | Optional isolated workspaces | Pay-as-you-go compute; strict per-sandbox egress needs Tier 3 | Accepted isolation decision | Disabled |

## Composio

**Verified**

- Free plan: up to 3 members, 10,000 tool calls per month, a one-time $2 credit. App tool calls stop at 10,000 per month on Free. Standard ($18 per seat per month) is listed as "coming soon". Zero data retention, Firewall, and SSO are not included on Free. Enterprise lists SOC 2 Type II, ISO/IEC 27001:2022, and bring-your-own-cloud.
- Credentials are stated to be stored with AES-256 and isolated from application code and LLM context.
- Authentication: an auth config per toolkit and a connected account per user, grouped by a developer-supplied `user_id`. Composio-managed OAuth "works in production". Composio recommends your own OAuth app for higher volume, dedicated rate limits, your own name on the consent screen, and granular scope control.
- Connected account statuses: `INITIATED` (auto-expires after 10 minutes), `ACTIVE`, `EXPIRED` (cannot be refreshed automatically), `FAILED`.
- The connect callback appends `status`, `connected_account_id`, and any caller query such as `user_id` to the redirect URL. These are caller-controllable and must not be trusted.
- `initiate()` is retired for Composio-managed OAuth (new organizations from 2026-05-08, all from 2026-07-03); hosted Connect Link (`link()`) replaces it. Custom OAuth configs keep `initiate()`.
- By default, `link()` refuses a second active connection for the same user and auth config unless multi-account mode is enabled.
- Triggers deliver to one webhook URL per project. Gmail and Outlook are listed as realtime-capable; Gmail can also poll. Bring-your-own OAuth may require registering Composio's ingress URL with the provider.
- Webhook signing: headers `webhook-id`, `webhook-timestamp`, `webhook-signature`; HMAC-SHA256 over `{webhook-id}.{webhook-timestamp}.{rawBody}`; SDK default tolerance 300 seconds; secret retrievable and rotatable; outbound IPs are dynamic.

**Unresolved**

- The public pricing page reviewed describes workspace plans. Terms for a multi-tenant product whose end users each connect accounts (volume, overage, and permitted commercial use) were not found. **Open**, must be confirmed with Composio before production.
- Data retention of tool inputs and outputs on plans without zero data retention, and where they are processed. **Open**; blocks sending private email content through Composio until accepted.
- Whether tool execution supports an idempotency key or a lookup that proves whether a send happened. Not found. Treat as `idempotency = none` until verified.
- Broker API key scoping (per environment, per project) and rotation without user reconnection. To verify.

## Gmail

**Verified**

| Scope | Google class | Scout use |
|---|---|---|
| `gmail.send` | Sensitive | Send an approved message |
| `gmail.labels` | Non-sensitive | Not needed |
| `gmail.readonly`, `gmail.metadata`, `gmail.compose`, `gmail.modify` | **Restricted** | Reading mail, metadata, drafts. Disabled |

- Restricted scopes require restricted-scope OAuth verification. Apps that access restricted data from or through a third-party server must pass a security assessment by a Google-approved assessor (CASA) at least every 12 months. Exceptions include personal use, development and testing with listed test users, and internal-only apps.
- Quotas: 1,200,000 quota units per minute per project; 6,000 per minute per user per project. `messages.send` and `watch` cost 100 units each. Full message format costs three times the `metadata`/`minimal` format.
- Usage tiers: Standard Tier is enabled by default and never produces charges. From 2026-11-24, projects can't request more quota without enrolling in the Scaled Tier or attesting to the internal-use exception. From 2027-04-01, unenrolled projects revert to Standard limits, and Scaled Tier charges apply above daily no-charge allowances.
- Sending limit: 500 recipients per message, plus account sending limits.
- Push: `watch` publishes to Cloud Pub/Sub; renew at least every 7 days (daily recommended); notifications carry only the email address and a `historyId`; changes are read with `history.list`.

**Scout implications**

- The only candidate Gmail capability is `email.send` with `gmail.send`. Scout drafts and approves content in its own UI, so provider drafts (`gmail.compose`, restricted) are not needed.
- Without a read scope Scout cannot prove whether an ambiguous send happened. An ambiguous `email.send` becomes `unknown` and asks the user to check their Sent folder. It is never retried ([external actions](external-actions-and-documents.md#2-idempotent-external-actions)).
- Private email discovery ([M0.4](../discovery/source-registry-and-adapters.md#public-and-private-source-separation)) needs a restricted read scope. It stays disabled until the owner of the OAuth client has completed restricted-scope verification and the assessment. With Composio-managed OAuth, that is Composio's client. Which applies is **Open**.

## Outlook (Microsoft Graph)

**Verified**

- `sendMail` requires delegated `Mail.Send` for work or school and personal Microsoft accounts. It returns `202 Accepted` with no body, and acceptance does not mean delivery completed. No idempotency key is documented.
- Outlook service limits apply per app ID and mailbox: 10,000 requests per 10 minutes, 4 concurrent requests, 150 MB of uploads per 5 minutes.
- Change notification subscriptions for Outlook messages last under 7 days (10,080 minutes), or under 1 day (1,440 minutes) with resource data. Subscriptions support `clientState` (up to 128 characters) and lifecycle notifications.
- Microsoft recommends that organizations allow user consent only for apps from verified publishers. The built-in `microsoft-user-default-low` policy limits user consent to verified-publisher apps and selected permissions.

**Scout implications**

- The only candidate is `email.send` with `Mail.Send`; reading mail stays disabled for parity with Gmail and data-minimization reasons.
- Users in organizations that restrict consent may be unable to connect without admin consent or a verified publisher. With a Scout-owned client, Microsoft publisher verification is a prerequisite (**Open**).
- An ambiguous `sendMail` is `unknown`, like Gmail.

## LinkedIn

**Verified** (Microsoft Learn LinkedIn documentation, last updated 2025-06-26, read 2026-12-07)

| Access | Permission | What it allows |
|---|---|---|
| Self-serve: Sign In with LinkedIn using OpenID Connect | `openid`, `profile`, `email` | Name, headline or lite profile, photo, primary email (email may be absent). LinkedIn states this does not verify identity |
| Self-serve: Share on LinkedIn | `w_member_social` | Post, comment, and like on behalf of the member |
| Partner-only: Talent (Recruiter System Connect, Apply Connect, Apply with LinkedIn, Premium Job Posting) | By application as an ATS partner | Recruiting and job-posting integrations for partners |
| Partner-only: Sales Navigator (SNAP), Marketing (Advertising API) | By approval | Sales and advertising integrations |
| Closed: Compliance | `r_compliance`, `w_compliance` | Not requestable |

**Scout implications**

- No self-serve permission supports job search, reading full work history or skills for profile import, applying to jobs, messaging, or reading connections. Partner programs target ATS, sales, and marketing vendors, and Scout's eligibility is unverified.
- Automated retrieval of LinkedIn pages is not an approved capability. The LinkedIn User Agreement and prohibited-software page could not be retrieved by automated fetch during this review. Contractual limits on automation must be confirmed by human legal review. Until then, any LinkedIn automation is treated as prohibited (fail closed).
- Users may paste a LinkedIn job's details or URL as a user-supplied record ([BR-010](../../product/business-rules.md)). Scout does not fetch LinkedIn URLs automatically.
- Posting through `w_member_social` is technically available but has no product requirement. It is not proposed.
- Using LinkedIn as a sign-in method would be an identity-provider decision for Better Auth, not a connected-tool capability. It is out of M0.8 scope.

All LinkedIn capabilities remain **Disabled** ([BR-015](../../product/business-rules.md), [ARC-042](../acceptance-criteria.md)).

## UploadThing

**Verified**

- Plans: Free ("2GB App"): 2 GB storage shared across apps, 7-day audit log retention. $10/month: 100 GB, 30-day audit logs, Regions, **Private Files**. Usage-based from $25/month for 250 GB.
- "Regions and Private files are only available on paid plans." The default region is `AWS us-west-2` (Seattle); 10 regions include Frankfurt, Zurich, and Dublin. Changing region affects only new uploads.
- Files are served from `https://<APP_ID>.ufs.sh/f/<FILE_KEY>`. Private files are accessed through presigned URLs generated server-side.
- Authentication runs in Scout's server middleware before upload; upload completion is reported to the server.

**Scout implications**

- The free plan cannot meet the M0.6 invariant that storage is private by default ([threat model](../trust-security/threat-model.md#security-invariants-and-fail-closed-conditions)). CV upload stays disabled until a paid plan with private access control is configured and verified.
- Region selection is a data-residency decision (**Open**). It must be chosen before the first upload, because existing files do not move.
- Signed URL lifetime, callback signature mechanics, malware scanning, and deletion guarantees must be verified before enablement (**Open**).

## DeepSeek

**Verified**

- Models: `deepseek-flash` (DeepSeek-V4.1-Flash-1017) and `deepseek-v4-pro` (DeepSeek-V4-Pro-0813). Context length 1M tokens; maximum output 384K. JSON output and tool calls supported on both. Thinking mode is the default and can be switched.
- Pricing per 1M tokens, off-peak / peak: Flash input cache hit $0.003 / $0.006, cache miss $0.15 / $0.30, output $0.60 / $1.20. Pro input cache hit $0.022 / $0.044, cache miss $0.66 / $1.32, output $1.98 / $3.96. Off-peak is half of peak. Peak is 01:00–04:00 and 06:00–10:00 UTC on weekdays, excluding Chinese public holidays.
- Billing deducts from a topped-up or granted balance. Prices may change.
- Concurrency is per account: 2,500 for Flash, 500 for Pro; excess returns HTTP 429. The `user_id` parameter isolates content safety, KV cache, and scheduling per end user. It must not contain personal information (≤ 512 bytes).
- Context caching on disk is on by default; cache hits apply to fully matched persisted prefixes.
- DeepSeek also offers server-side web search and fetch, file parsing and OCR, and speech APIs.
- The Open Platform terms make the developer responsible for disclosing processing rules to end users and obtaining consent or another legal basis for delegating personal-information processing to DeepSeek. DeepSeek's privacy policy covers its own services, states that data is processed and stored in the People's Republic of China, and describes use of data to train models. It states that it does not cover end users of developer applications.

**Unresolved**

- Retention, training use, and processing location for API inputs and outputs of developer applications were not found in the terms reviewed. **Open**. Tenant-private inputs (CV text, profile, private email, drafts) are not sent until a data-processing and cross-border-transfer review is accepted ([M0.6 open legal items](../trust-security/README.md#status-and-open-decisions)).
- None for the SDK path. Verified in the AI SDK DeepSeek provider documentation: it exposes a `userId` option (opaque, `^[a-zA-Z0-9_-]+$`, at most 512 characters, no personal data) and reports `promptCacheHitTokens` and `promptCacheMissTokens` in provider metadata. It also states that the AI SDK routes plain model strings through Vercel AI Gateway by default.

**Scout rules (SDK)**

- Use an explicitly configured DeepSeek provider instance, never a bare model string. Routing through AI Gateway would add an intermediary processor that has no accepted data-processing review.
- Settle token usage from the reported cache-hit and cache-miss counts ([M0.7 token accounting](../economics/quota-and-metering.md#4-token-accounting)).

**Scout rules**

- Server-side search and fetch tools are never enabled. They would bypass the source registry, compliance gates, and provenance ([M0.4](../discovery/README.md)).
- DeepSeek file parsing and OCR are not used for CVs without a separate decision.
- Model identifiers, thinking mode, and fallback configurations are versioned configuration pinned to skills ([M0.7 model fallback](../economics/cost-controls-and-degradation.md#model-fallback)).

## Trigger.dev

**Verified**

- Free: $5/month credits, 20 concurrent production runs, 10 schedules per project, 1-day log retention and query period, 10 concurrent Realtime connections. Hobby $10/month: 50 concurrency, 100 schedules, 7-day logs. Pro $50/month: 200+ concurrency, 1,000+ schedules, 30-day logs.
- Concurrency is allocated per environment. Queue size is limited per queue (Free production 10,000). Runs have a maximum queued TTL of 14 days.
- Payloads up to 3 MB; payloads and outputs over 512 KB are offloaded to object storage and retrievable as presigned URLs.
- Idempotency keys are scoped to `run` (default), `attempt`, or `global`, isolated per task and environment, with a TTL. Provider idempotency keys should derive from a value stable across attempts.

**Scout implications**

- Schedules are platform wake-ups, never per user. Scout stores schedule intent ([M0.5](../agent-runtime.md#scheduling-prioritization-and-concurrency)).
- Task payloads carry only IDs and versions. Private content is reloaded from Scout under tenant scope, because Trigger.dev stores payloads and outputs.
- Trigger.dev idempotency complements, but never replaces, Scout's action history and logical work keys.
- Trigger.dev Realtime is not used for user projections; Scout's SSE remains the projection channel.

## MapLibre, tiles, and geocoding

**Verified**

- MapLibre is a client rendering library. Basemap tiles and geocoding come from separate providers.
- OpenStreetMap public tile servers: free OSM data but donation-funded servers, best effort, no SLA, may block without notice. They require attribution, a valid identifying User-Agent and Referer, and caching. Bulk download and prefetch are forbidden.
- Public Nominatim: absolute maximum 1 request per second for the whole application, no autocomplete, periodic app requests discouraged, results must be cached, personal data must not be submitted. Commercial applications are warned about relying on it.

**Scout implications**

- The public OSM tile and Nominatim servers are not production dependencies. Candidates are a self-hosted OSM-derived tile archive (native, T2), a contracted tile provider, and a self-hosted or contracted geocoder. Selection is **Open**, consistent with the open geocoding provider in [M0.4](../discovery/README.md#open-configuration-preserved).
- Manual radius and polygon drawing works without any geocoder and is the native fallback.
- Globe projection (verified 2026-12-07, added for M0.10): released in MapLibre GL JS 5.0.0 (January 2025), enabled with `setProjection({ type: 'globe' })`, transitions to Mercator at higher zoom, and reprojects the same Mercator vector and raster tiles, so it needs the same tile source. Not available in MapLibre Native. Sources: `maplibre.org/roadmap/maplibre-gl-js/globe-view/`, `github.com/maplibre/maplibre-gl-js/releases/tag/v5.0.0`.
- Geocoding receives only place-level queries, never personal addresses.
- The MapLibre library license must be recorded in the verification record (not re-verified in this review).

## Daytona

**Verified**

- Pricing per hour: $0.0504 per vCPU, $0.0162 per GiB of memory, storage per GiB after the first 5 GiB free.
- Organization tiers: Tier 1 (email verified) 10 vCPU / 10 GiB / 30 GiB; Tier 2 (card linked, $25 top-up) 100 / 200 / 300; Tier 3 ($500 top-up) 250 / 500 / 2,000.
- Network: on Tiers 1 and 2, network access is restricted at the organization level and cannot be overridden per sandbox. On Tiers 3 and 4, per-sandbox `networkAllowList`, `domainAllowList`, or `networkBlockAll` can be set, and an allow list blocks even essential services.

**Scout implications**

- Daytona stays disabled ([M0.5](../agent-runtime.md#optional-on-demand-daytona-workspaces)). The deny-by-default egress control Scout would need is available per sandbox only on Tier 3 or above, unless an accepted review shows the Tier 1–2 organization restriction is sufficient. **Open**.

## Sources

All retrieved 2026-12-07.

- LinkedIn: `learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access`, `.../consumer/integrations/self-serve/sign-in-with-linkedin-v2`, `.../consumer/integrations/self-serve/share-on-linkedin`. User Agreement and prohibited-software help page: not retrievable by automated fetch.
- Gmail: `developers.google.com/workspace/gmail/api/auth/scopes`, `.../gmail/api/guides/push`, `.../gmail/api/reference/quota`; `developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification`.
- Microsoft Graph: `learn.microsoft.com/en-us/graph/api/resources/subscription`, `.../graph/throttling-limits`, `.../graph/api/user-sendmail`; `learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent`.
- Composio: `composio.dev/pricing`, `docs.composio.dev/docs/authenticating-tools`, `.../docs/triggers`, `.../docs/custom-auth-configs`, `.../docs/setting-up-triggers/subscribing-to-events`.
- UploadThing: `uploadthing.com/pricing`, `docs.uploadthing.com/concepts/regions-acl`, `docs.uploadthing.com/working-with-files`.
- Vercel AI SDK: `ai-sdk.dev/providers/ai-sdk-providers/deepseek`.
- DeepSeek: `api-docs.deepseek.com/quick_start/pricing`, `.../quick_start/rate_limit`, `.../guides/kv_cache`; `cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html`, `.../deepseek-open-platform-terms-of-service.html`.
- Trigger.dev: `trigger.dev/pricing`, `trigger.dev/docs/limits`, `trigger.dev/docs/idempotency`.
- OpenStreetMap Foundation: `operations.osmfoundation.org/policies/tiles/`, `operations.osmfoundation.org/policies/nominatim/`.
- Daytona: `daytona.io/pricing`, `daytona.io/docs/en/network-limits`, `daytona.io/docs/en/limits`.
