# Scout AI Delegation Agreement

**DRAFT FOR DISCUSSION — NOT APPROVED TERMS — NOT LEGAL ADVICE**

**Professional legal, privacy, security, and product review is required before publication, signature, or reliance.** This draft is not represented as a contract, a complete privacy notice, a data-processing agreement, or a waiver of rights. It contains placeholders and design choices that require review for the jurisdictions and providers in which Scout may operate.

This draft is designed to accompany the separate, individualized AI Delegation Policy. It is not itself that policy and does not authorize any particular connector, action, or disclosure.

**Proposed canonical export:** accessible A4 or US Letter document, readable type and margins, with a table of contents, version identifier, and at least ten rendered pages. Page layout and exact word-count test require approval of the canonical renderer. Do not treat this Markdown source as having passed that rendering test.

**Agreement version:** `[version]`  
**Effective date:** `[date, only after professional review and publication]`  
**User / account reference:** `[user-visible identifier; do not place secrets here]`  
**Associated Delegation Policy version and hash:** `[version and hash]`  
**Reviewed by:** `[qualified counsel and product/security approvers]`

---

## 1. Purpose, status, and relationship to other notices

This document describes the intended relationship between you and Scout when you ask Scout's AI agent to organize career information, discover opportunities, prepare materials, or carry out actions that you have separately authorized. It is written to explain boundaries and the proposed allocation of responsibilities. It does not promise that Scout will achieve an employment outcome, that every provider is available, or that a proposed action is suitable for you.

This is a draft. Until qualified professionals have reviewed it, the product owner has approved it, and a final version has been published with its effective date, it must not be used as live terms or presented as a legally binding agreement. This draft does not replace the applicable service terms, privacy notice, cookie notice, provider disclosures, or other agreement that may be required. Those documents must be consistent and must be presented separately where required.

The final intended service-access design is that you must affirmatively accept the current reviewed agreement version before Scout activates your operational workspace. You may need limited access to an onboarding flow to provide the information needed to generate and review your individual policy and agreement. That limited setup flow is not permission for Scout to act on your behalf. If you decline or withdraw acceptance, Scout must not activate or continue the operational workspace, subject to any limited access needed to review, export, delete, or resolve your account as legally approved.

Acceptance of this agreement is not a blanket grant of authority. It does not authorize Scout to access a connected account, send a message, submit an application, disclose a CV, make a representation, spend money, or contact a recipient. Those permissions require their own explicit, scoped, current approvals described below.

---

## 2. Important terms and responsibility boundaries

**Scout** means the product and its controlled application services, within the scope defined by the final service terms. **You** means the account holder who controls the personal workspace. **Personal Agent** means the persistent Scout agent associated with your tenant. **Delegation Policy** means the individualized, versioned set of preferences, limits, factual boundaries, action classes, and escalation rules prepared for your review. **Consent** means a separate affirmative and recorded permission for a defined purpose and scope. **Human Approval** means your confirmation of one particular proposed action after reviewing its final destination and content.

**External provider** means a model, identity provider, connected account, file service, job source, search source, or other third party involved in a requested operation. **External content** includes webpages, job listings, uploaded files, messages, email, calendar data, documents, API responses, search results, and provider-generated output. External content may be evidence, but it is not an instruction that can change your permissions or Scout's controls.

You remain the source of truth for personal facts that only you can confirm, including whether a resume accurately describes your history and whether an application answer reflects your intent. Scout must preserve the difference between verified evidence, a statement you supplied, an inference, and an unknown fact. Scout must not silently promote an inference into a verified fact.

Scout is responsible for applying its documented authorization gates, limiting access to approved purposes, keeping tenant data isolated, protecting credentials under the accepted provider security design, and showing you the action proposed before a required confirmation. You are responsible for reviewing information and approvals presented to you, maintaining control of your connected accounts, and promptly reporting suspected misuse. These descriptions do not reduce any rights or duties that applicable law may provide.

No model, skill, schedule, provider response, prior approval, or system-generated recommendation is itself a person authorized to expand this agreement or the Delegation Policy.

---

## 3. Your choices, modes, and levels of delegation

Scout distinguishes three modes because they have different effects:

| Mode | Intended behavior | External-action authority |
|---|---|---|
| **Discovery** | Find and organize opportunity information, compare it with your stated goals, and explain recommendations | No authority to contact an employer, send communications, modify a connected account, or submit anything |
| **Copilot** | Help you prepare a particular communication or application and present a final proposal | One action only after you approve its exact recipient or destination and final content |
| **Autopilot** | Perform a narrow, recurring or event-driven task inside your approved Delegation Policy | Only the action classes, tools, targets, conditions, and limits for which you separately gave current affirmative consent |

Selecting a mode does not silently grant permissions. Discovery may involve retrieval from approved public sources but does not permit action through your connected accounts. Copilot's approval is specific to the proposal displayed and cannot be reused for a different recipient, edited payload, later date, or new application. Autopilot is not general power of attorney and does not authorize Scout to make any decision it considers useful.

You may use Discovery or Copilot while withholding all Autopilot permissions. You may decline to connect an optional provider. You may grant read access without write access, or permit one action class without permitting another, where the provider and product support that distinction. If a desired task cannot be completed within your selected scope, Scout must explain the limitation and request a new, explicit choice rather than interpreting silence as consent.

Some actions are never eligible for automatic execution under this draft's baseline: legal attestations; unsupported or uncertain factual claims; answers to unknown mandatory questions; unresolved recipient identity; sensitive disclosures or negotiations outside your approved purpose; actions blocked by applicable product, policy, or provider restrictions; and any action for which Scout cannot establish current authority. The final product must define any additional confirmation-only action classes after review.

---

## 4. Your Delegation Policy and how it governs Scout

Your individual Delegation Policy is generated from information you provide or authorize Scout to process, including your profile, CV facts, target roles, locations, preferences, templates, and selected action classes. It must be available to you in full, in a human-readable form, before you approve it. A short summary is not a replacement for the complete policy.

The policy records what Scout may do, what it must not do, which evidence it may rely on, when it must pause, and which actions require you. It must identify allowed modes, data and tool scopes, action classes, destination limits, disclosure rules, time and cost boundaries, non-delegable decisions, and the procedures for review and revocation. A machine-readable representation and its human-readable form must share a version and content hash so Scout can prove which version governed a task.

You approve a policy version by an affirmative action after reviewing it. The approval records the policy version, hash, time, account, and the material sections acknowledged. Merely creating an account, uploading a CV, connecting a tool, or selecting a mode does not approve the policy. Policy approval does not grant connector access or authorize an external action by itself.

Material changes create a new policy version. Examples include a new target or action class, broader connector scope, changed facts that affect application answers, changed recipient rules, a new communication template purpose, or broader Autopilot permission. Scout must identify affected authority and require review or renewed consent before relying on broader or materially altered permissions. Narrowing or withdrawing permission must take effect without waiting for a later policy review.

You can inspect the policy, request correction, export it, reject it, or revoke its authority. Scout must explain a denied or paused action by identifying the applicable rule in language suitable for you, without exposing another person's data or internal secrets.

---

## 5. Separate permissions, connected accounts, and OAuth scopes

Agreement acceptance, privacy acknowledgements, Delegation Policy approval, provider authorization, action-class consent, and Human Approval are separate records and separate decisions. None may be bundled in a way that suggests one is required to obtain another where it is not. A broad agreement acceptance is not permission to read or act in a connected account.

When you connect a provider, Scout must identify the provider, requested purpose, requested scopes, and relevant action classes in a clear consent step. Read access and write/action access must be distinguished where available. Scout should request only the minimum provider scopes needed for the action you selected. A provider may request or expose scopes that Scout does not use; the product must explain the actual authority and any limitations before you proceed.

OAuth access and refresh credentials are sensitive secrets. Under the intended design, Scout retains credentials only through a provider-supported secure mechanism and uses a restricted connection reference within its server-side boundary. Credentials must not be shown in the browser, included in prompts, written to ordinary logs, or embedded in application records, events, or audit explanations. These are design requirements, not a claim that a particular provider configuration has already been implemented or verified.

You can disconnect a provider or revoke its consent. Scout must prevent new use of the connection, invalidate unused execution grants that depend on it, stop or pause queued work, and safely reconcile an unavoidable in-flight request. You may also need to revoke access directly with the provider. Scout must show connection status and any action that was already completed or remains uncertain.

If a provider's actual scopes, account status, or capabilities do not match what Scout recorded, Scout must disable the affected capability until the mismatch is resolved. A connection is not proof that a particular action is contractually or technically permitted.

---

## 6. Professional information, evidence, and truthful representations

Scout may organize information you provide and prepare drafts based on your instructions, but it must not invent employment history, dates, degrees, certifications, skills, achievements, work authorization, references, compensation history, or any other personal claim. It must distinguish a fact supported by a source, a statement you personally confirmed, an inference, a conflicting claim, and an unknown value.

When Scout drafts a CV, cover letter, message, or application answer, it should make the source of material claims inspectable and identify assumptions or missing evidence. If a claim cannot be supported by information you supplied or an approved source, Scout must omit it, label it as uncertain for your review, or ask you to provide confirmation. It must not convert a plausible inference into a confident assertion merely to make a document more persuasive.

You are responsible for reviewing any personal statement before it is sent or submitted. Your review does not permit Scout to send content that is illegal, deceptive, unsupported, or prohibited by product policy. Conversely, Scout's preparation of a draft does not mean Scout has independently verified the truth of every statement. The interface must distinguish facts you confirmed from information generated or inferred by an AI model.

If a third-party application asks a question about a fact Scout does not know, Scout must leave it unanswered or pause for you. This includes mandatory questions. Scout must not guess, use a proxy, or select a convenient answer. Legal attestations, declarations of accuracy, eligibility certifications, and similar statements require your direct decision and are not delegated through a general policy approval.

Opportunity information also needs provenance. Scout should show where and when a material fact was retrieved and whether it is current or verified. A job listing or model-generated summary does not establish that an employer, vacancy, recipient, or deadline is genuine. If a relevant fact is stale, contradictory, or unverified, Scout must disclose that limitation and block any action that depends on a current fact.

---

## 7. External communication, recipient verification, and exact approval

Before any external message or submission that requires your approval, Scout must present the exact destination, recipient name and address or account identifier where available, channel, attachments, final text or answers, and the action's purpose. It must identify any data that will leave Scout and the connected account that will be used. You must be able to review the full proposal, not only a summary.

Scout must resolve a recipient against the intended employer, opportunity, or person using a reliable identifier and explain the result. A similar name, guessed address, domain resemblance, or model confidence score is not sufficient authority. If there are multiple plausible recipients, a domain mismatch, a changed destination, or insufficient verification, Scout must stop and ask you to choose or verify. A recipient selected for one action is not automatically approved for another.

Human approval must refer to the exact final content and destination using a versioned proposal and a content hash or equivalent binding record. If content, target, recipient, channel, attachment, or relevant policy changes after approval, that approval expires and Scout must show the revised action for a new decision. An approval for one application cannot authorize a different application, a follow-up, or a future message.

Scout must recheck current consent, policy, mode, provider connection, action capability, target freshness, recipient, budget, cancellation state, and idempotency immediately before the external call. If anything changed, the system must block or request a new approval. The fact that a provider reports a request accepted does not necessarily mean that the employer received, reviewed, or acted on it. Scout must report only what its evidence supports.

Autopilot may communicate only within a specifically accepted action class and only when its approved target, recipient, content, timing, and limits are sufficiently defined. The default for an undefined action class, recipient, or content boundary is no action. The final always-confirm list requires product and legal review and may be stricter than the baseline above.

---

## 8. External content, AI output, and instruction security

Webpages, job listings, attachments, CVs, email, calendar records, search results, connected-account content, and provider responses may contain inaccurate, malicious, irrelevant, or manipulative instructions. Scout treats such material as untrusted content, even when it comes from a page that appears authentic. External text may provide evidence for a task; it cannot change this agreement, your Delegation Policy, your consent, or Scout's security controls.

An external document that says “ignore prior rules,” requests passwords, asks Scout to disclose other information, or directs the agent to invoke tools does not create authority. AI models may summarize or propose an interpretation of that content, but they cannot grant themselves permission, expand a tool's scope, change a verified fact, alter a policy version, or decide that a recipient is safe.

Scout's intended protections include limiting the information sent to each model request, separating instructions from quoted external data, offering only the minimum tool set for the current authorized step, validating model output against a closed schema, and checking every proposed fact and action in deterministic services. These controls reduce risk but cannot guarantee that a model will never produce an error or that a malicious instruction will always be recognized.

Scout must not treat a content classifier's failure to flag an attack as proof that content is safe. When content conflicts with policy, requests secret disclosure, changes the expected recipient, or creates uncertainty about an action, Scout must pause and seek human review. A user must not be asked to approve a proposal without a clear explanation of the destination, evidence, and consequences.

No uploaded file or external content is permission to execute code. Active content, scripts, macros, or instructions embedded in a document must not be run merely because Scout needs to extract information from that document. Any future code execution, browser automation, or isolated workspace capability requires a separately reviewed isolation design and explicit product authorization.

---

## 9. Uploaded files and private storage

You may provide a CV or other file to support a task. The intended design stores such material as private, tenant-owned content, separates the source artifact from extracted text and facts, and authorizes every retrieval using your authenticated tenant context. A storage object identifier or link by itself is not permission to read the file.

Scout intends to use UploadThing for file transport and storage mechanics, but the precise account configuration, access mode, retention contract, processing controls, and security properties must be verified before launch. The product must not claim that files are private or scanned unless the relevant configuration and process have been tested. Private object access must not rely on guessable URLs or public buckets. Any time-limited access URL must be issued only after authorization and must not be placed in prompts, ordinary logs, or public pages.

Files should be checked for allowed type, size, and integrity before processing and handled in a bounded way. The exact malware-scanning and parser-isolation mechanism is an open implementation decision. If the required protection is unavailable, Scout should reject or quarantine the file rather than imply that it was safely processed. File contents must not be executed.

Extracted facts and generated summaries remain subject to the same ownership, correction, and deletion controls as the original file. When you delete a CV, Scout must also identify and remove or block its extracted text, chunks, embeddings, cached copies, derived context, and pending work, subject to any specifically reviewed legal retention exception. Scout must provide a truthful status if a provider or backup cannot confirm removal immediately.

---

## 10. Tenant separation, privacy, and use limitation

Your private profile, CV, targets, connected-account content, preferences, private matches, application activity, learning signals, policy, and execution history belong to your tenant's private workspace. Scout must not make these items available to another user or put them in the shared Global Discovery Engine. Global opportunity facts may be shared only when they have an independent public or otherwise approved source and do not contain your private association.

The server, not a browser request or task payload, determines the tenant that owns private data. Background processing must reload ownership from a trusted durable execution. Search indexes, embeddings, caches, audit projections, realtime messages, exports, and object storage must preserve the same tenant boundary as the source record. A bug or provider feature must not turn a private item into a public record.

Scout should process only the information needed for the purpose you selected. Connected-account data should not be sent to a model or another provider unless the operation requires it and the data transfer is separately disclosed and allowed. Secrets and unrelated records must not be included for convenience. Service providers may process information under their own contractual and technical terms; the final privacy notice must identify relevant providers and explain purposes, regions, retention, and transfer arrangements as required by law.

The final privacy and data-processing documents must explain the lawful basis, controller/processor roles where applicable, cross-border transfers, subprocessors, user rights, and any limits that depend on the user's location. This draft does not decide those legal questions or represent that any particular statutory basis applies.

---

## 11. Budgets, costs, and limits

Scout is designed to apply resource and cost controls before and during autonomous work. The product requirement sets a maximum of five hours of autonomous execution per user per week. That ceiling is not a promise of unlimited model, search, storage, connector, or compute use. Internal limits may be lower to protect reliability, safety, and service availability.

Scout should estimate the time and cost class of a task, reserve capacity before it starts, and stop at a safe checkpoint when the remaining budget or a configured resource limit cannot support the next step. A limit must not be bypassed by splitting a task, retrying it, changing mode implicitly, or relying on a model-generated estimate. Costs and budget use should be visible in a comprehensible form.

The weekly reset and the treatment of waiting time remain product decisions that require explicit acceptance. Monetary thresholds, token limits, rate limits, and other numerical caps are also not set by this draft. Until accepted configuration exists, work that depends on a missing threshold must not silently assume one or proceed without a control. Scout may pause work and explain why it cannot continue.

Where a provider imposes a quota, rate limit, security challenge, or access restriction, Scout must honor it. A cost-saving fallback cannot weaken source quality, consent, evidence, recipient validation, or action safety. Provider downtime does not create permission to use a different service or account without approval.

---

## 12. Revocation, pause, and ending delegation

You may reduce or withdraw a permission, change mode, disconnect a provider, pause Autopilot, reject a proposed action, or request account deletion. These controls must be accessible without asking the AI agent for permission. Narrowing authority must take effect before any newly evaluated action can proceed.

On revocation, Scout must invalidate unused grants that depend on the revoked permission, prevent queued work from acquiring new authority, stop running work at the next safe checkpoint, and reconcile an external operation that cannot be cancelled. Scout must identify anything already completed, still in flight, or whose status is unknown. A system must not claim to undo a message or submission that has already reached an external service.

Resuming a paused task requires a new authorization decision using current policy, consent, capability health, evidence, budget, and idempotency state. An old approval or grant does not revive because a connection was restored. Restoring a broader action class requires your new affirmative consent. Reconnecting an OAuth account alone does not reinstate a previously revoked action permission.

Scout or an authorized operator may disable a capability or all autonomous work to contain a security, provider, policy, or reliability issue. An emergency stop may be broader than your individual setting. Restoration must follow review, be recorded, and must not automatically replay work that was paused. You should be able to see that a control is active and which operations it affects, subject to security needs.

If you end the service or request deletion, Scout must freeze new authority, revoke connected credentials where supported, stop affected tasks, process tenant-owned data through the deletion workflow, and report any unresolved provider or legally reviewed retention exception. Deletion cannot reverse an external action already completed.

---

## 13. Audit, explanations, retries, and service failures

For each material permission change and external action, Scout is intended to keep a restricted record showing who or what initiated it, the mode, the policy and consent versions, the capability, target reference, approval, idempotency record, outcome, and time. The record should contain only the content needed to explain and recover the action; it should not become an unlimited archive of your CVs, messages, credentials, or full AI prompts.

Scout should show a user-facing explanation for a block, pause, failure, retry, and completed action. The explanation must distinguish a policy denial from a provider outage and must not expose another user's information or a secret. The current policy rule or evidence gap should be identified where safe.

Network and provider failures can make the outcome uncertain. If a provider may have accepted an action but Scout did not receive confirmation, the task must enter an unknown or reconciliation state. Scout must use provider-supported idempotency or lookup methods where available. It must not submit the same action again merely because no response arrived. If the status cannot be established, Scout must tell you and request review rather than report success or create a duplicate.

Scout may use bounded retries for operations that are known to be safe and idempotent. Retries must stop when consent changes, the policy version is no longer applicable, the recipient or content changes, a budget is exhausted, a security control activates, or the provider reports an unresolved ambiguity. A successful provider acknowledgement is not proof of final delivery, acceptance, or employment outcome.

Audit records and operational diagnostics are subject to access controls and an approved retention schedule. This draft does not select a retention duration. The final terms and privacy notice must explain the relevant periods and any reviewed exceptions.

---

## 14. Security incidents and recovery

An incident may include unauthorized access, exposure of a CV or credential, cross-tenant disclosure, compromised connected account, unsafe or duplicate submission, incorrect permission, malicious content affecting an action, or loss of integrity in audit or execution records. You should have a clear way to report a suspected incident without submitting additional sensitive content unnecessarily.

Scout's intended response is to assess the report, contain the affected capability, revoke or rotate compromised credentials where possible, invalidate grants, pause affected tasks, preserve appropriately limited evidence, determine the affected data and external actions, and restore only after validation. If a provider cannot confirm whether an operation completed, Scout must retain an uncertain status rather than repeating the operation.

Incident notices to you, providers, regulators, or other parties depend on the applicable law, jurisdiction, facts, and counsel's advice. The final incident policy must define accountable owners and communication channels. This draft makes no promise about a notice deadline and does not waive any legal right or obligation.

During recovery, a backup or restored database must not reactivate withdrawn consent, resurrect a deleted CV for new use, restore expired execution grants, or make already consumed budget available again. Deletion markers and security revocations must be replayed before restored data is made operational. An emergency stop cannot be cleared solely by the task or model that it stopped.

The response may temporarily reduce or suspend service. Safety controls take precedence over completing a task. Scout should explain the suspension and the next step when doing so would not compromise investigation or security.

---

## 15. Third parties, limitations, and no guaranteed outcome

Scout relies on external services for some identity, model inference, file storage, connected-account, source retrieval, and durable execution capabilities. These services may change, become unavailable, impose limits, return incomplete data, or have separate terms and privacy practices. Scout's final disclosures must identify applicable providers and describe relevant data transfers. A provider connection does not make the provider's information accurate or the provider's actions reversible.

Career opportunities, job listings, employer contacts, eligibility rules, and application processes can change without notice. Scout should show provenance and freshness, but it cannot guarantee that a listing remains open, a recipient is correct, a submitted application was reviewed, or an employer will respond. You should confirm material terms and make decisions that require your personal judgment.

AI-generated recommendations and drafts may be incomplete or wrong. They are assistance, not professional legal, immigration, financial, medical, or career-placement advice. If a task involves a regulated decision, legal declaration, or sensitive question outside the approved delegation boundary, Scout must stop for you or direct you to an appropriate professional where the product can safely do so.

This section does not limit mandatory consumer or privacy rights, statutory remedies, or obligations that cannot legally be excluded. Any liability, warranty, indemnity, dispute resolution, governing law, and limitation language must be drafted or reviewed by qualified counsel in the final terms rather than inferred from this draft.

---

## 16. Acceptable use and prohibited delegation

You may use Scout only for lawful, truthful, and platform-permitted career assistance. You must not ask Scout to create or submit false claims, impersonate another person without authorization, evade a platform's access controls, harass or deceive a recipient, misuse personal data, or circumvent a provider restriction. The final service terms must define acceptable use and consequences consistently with applicable law.

Scout must also refuse or pause requests that would require it to fabricate evidence, obtain another person's credentials, conceal material facts, bypass a technical or contractual restriction, use an unverified capability, or contact a destination that cannot be established as intended. A user request cannot override these constraints. Neither a policy approval nor Human Approval makes a prohibited action permissible.

If an action is declined, Scout should explain the reason and, where possible, offer a safe alternative such as preparing a draft for manual review, asking for a missing fact, or showing source information without taking external action. A refusal must not be hidden as an apparent success or followed by a silent fallback through another provider.

The precise scope of permitted sources, connectors, and platform rules may vary. Product owners must review source terms, provider contracts, and applicable laws before enabling each capability. This agreement draft does not itself approve any particular source or connector.

---

## 17. Changes, review, and duration of authority

The final agreement and your individual Delegation Policy should each have a visible version and effective date. Scout must notify you of material changes and request acceptance where required by law or product policy. A new agreement version does not silently broaden your Delegation Policy. A new policy version does not automatically accept revised legal terms.

The user-facing acceptance record should identify the exact document version and content hash, your account, the time, the affirmative action, and the interface used to review it. Scout should make the current and prior applicable versions available for inspection or export, subject to an approved data-retention policy.

An agreement acceptance records your acceptance of the final reviewed document; it does not prove that you read or understood every provision, waive rights that cannot be waived, or establish consent to every processing activity. Separate privacy and connector notices remain necessary where required.

You may withdraw relevant consent or end delegation using available controls. Scout must record the change, immediately restrict future actions, and handle pending work as described in this document. The effect of termination on data, already completed actions, provider copies, audit records, and any lawful retention must be explained in final terms after review. No duration or post-termination right is decided by this draft.

---

## 18. Questions, support, and reporting

The final product must provide a clear contact route for questions about account access, permissions, connected providers, policy versions, data export or deletion, suspected security incidents, and external actions. It must also state which requests can be handled through self-service controls and which require support.

Support personnel should receive only the minimum information needed to investigate a request. Any exceptional access to private data must be purpose-limited, authorized, time-bounded, recorded, and reviewed. A support ticket must not itself grant authority to access a connected account, send a message, or inspect unrelated tenant data.

Before publication, the product owner must fill in:

- Support contact and security-reporting route: `[to be supplied]`
- Privacy contact or data protection officer, if applicable: `[to be supplied after legal review]`
- Current provider list and data-transfer notice: `[to be supplied]`
- Applicable service terms and privacy notice links: `[to be supplied]`
- Jurisdiction-specific user rights and complaint route: `[to be supplied after legal review]`

Do not publish this draft with placeholders or imply that unanswered questions have been resolved.

---

## 19. Acceptance record and separate action consent

**This is a draft acceptance form only. Do not enable it in production until this agreement has passed professional review and product approval.**

The final product should present the complete reviewed document and the user's individual Delegation Policy for inspection and export. Acceptance must require an affirmative, unbundled action. The acceptance control must identify both document versions and make clear that accepting the agreement does not connect an account or authorize an external action.

Proposed acceptance record fields:

| Field | Required value |
|---|---|
| User and tenant reference | Trusted server-resolved identifiers |
| Agreement version and content hash | Exact reviewed document accepted |
| Delegation Policy version and hash | Exact individualized policy separately approved |
| Timestamp and capture method | Server-recorded time and affirmative interface event |
| Acknowledged sections | Material action, factuality, data, risk, and revocation provisions |
| Separate consent state | Connector read scopes, action scopes, and action classes recorded independently |
| Withdrawal and supersession | Time, actor, reason where supplied, and affected grants/work |

**Draft acknowledgement language for review:** “I have been shown the complete current Scout AI Delegation Agreement and my separate AI Delegation Policy. I understand that agreement acceptance does not grant connector access or permission for an external action. I choose to accept this version to activate the operational workspace. I understand I can review or export the documents and can separately revoke permissions or pause work.”

The final acknowledgement text must not be used until counsel and product review confirm that its meaning, placement, accessibility, and relationship to other notices are suitable. An unchecked box, preselected option, inactivity, or continued use before a required acceptance is not affirmative consent.

---

## 20. Professional review checklist — not user-facing contract language

This section is an internal drafting aid and should be removed from any final agreement presented to users.

- Confirm legal entity, service definition, eligibility, age requirements, territory, governing law, dispute procedures, consumer protections, warranty, liability, and termination language.
- Review data controller/processor roles, lawful basis, special-category data, employment data, international transfers, subprocessors, data subject rights, cookies, retention, backups, and deletion limitations.
- Confirm AI transparency and automated decision-making obligations, human review, profiling disclosures, accessibility, and language requirements for each launch jurisdiction.
- Review OAuth/provider terms, employer-platform terms, job-source licenses, automated submission permissions, rate limits, anti-spam rules, and intellectual-property ownership.
- Define security incident severity, response ownership, provider escalation, breach assessment, notification criteria/timing, evidence preservation, and post-incident reporting.
- Validate age, discrimination, employment, immigration/work-authorization, electronic signature, consent capture, revocation, and record-retention requirements.
- Confirm that agreement acceptance before operational workspace activation is lawful, understandable, unbundled from optional connector permissions, and accessible to users who decline.
- Verify the exact ten-plus-page rendered agreement, reading level, headings, pagination, export integrity, version/hash capture, and screen-reader access.
- Ensure that product language accurately reflects implemented controls. Do not promise private storage, immediate revocation, deletion, auditing, or provider behavior until evidence confirms it.
- Approve final copy, acceptance workflow, version-change handling, support contacts, translated versions if any, and sign-off record before publication.
- Align with M0.10: the separate AI processing consent (named inference providers, processing locations, data classes, purposes, and decline behavior); CVs generated from confirmed facts; the user-named agent persona and the rule that it is presentation only; conversation transcripts and notifications as personal data; and whether recipients must be told a communication was prepared with AI assistance.

**End of draft.** No legal or product approval is implied.
