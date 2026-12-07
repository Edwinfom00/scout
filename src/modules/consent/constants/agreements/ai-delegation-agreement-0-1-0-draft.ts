import type { LegalDocumentSection } from "@/modules/consent/@types"

export const AI_DELEGATION_AGREEMENT_0_1_0_DRAFT_SECTIONS: readonly LegalDocumentSection[] = [
  {
    id: "purpose-and-status",
    title: "Purpose, status, and relationship to other notices",
    blocks: [
      { kind: "paragraph", text: "This document describes the intended relationship between you and Scout when you ask Scout's AI agent to organize career information, discover opportunities, prepare materials, or carry out actions that you have separately authorized. It is written to explain boundaries and the proposed allocation of responsibilities. It does not promise that Scout will achieve an employment outcome, that every provider is available, or that a proposed action is suitable for you." },
      { kind: "paragraph", text: "This is a draft. Until qualified professionals have reviewed it, the product owner has approved it, and a final version has been published with its effective date, it must not be used as live terms or presented as a legally binding agreement. This draft does not replace the applicable service terms, privacy notice, cookie notice, provider disclosures, or other agreement that may be required. Those documents must be consistent and must be presented separately where required." },
      { kind: "paragraph", text: "The final intended service-access design is that you must affirmatively accept the current reviewed agreement version before Scout activates your operational workspace. You may need limited access to an onboarding flow to provide the information needed to generate and review your individual policy and agreement. That limited setup flow is not permission for Scout to act on your behalf. If you decline or withdraw acceptance, Scout must not activate or continue the operational workspace, subject to any limited access needed to review, export, delete, or resolve your account as legally approved." },
      { kind: "paragraph", text: "Acceptance of this agreement is not a blanket grant of authority. It does not authorize Scout to access a connected account, send a message, submit an application, disclose a CV, make a representation, spend money, or contact a recipient. Those permissions require their own explicit, scoped, current approvals described below." },
    ],
  },
  {
    id: "terms-and-responsibilities",
    title: "Important terms and responsibility boundaries",
    blocks: [
      { kind: "paragraph", text: "**Scout** means the product and its controlled application services, within the scope defined by the final service terms. **You** means the account holder who controls the personal workspace. **Personal Agent** means the persistent Scout agent associated with your tenant. **Delegation Policy** means the individualized, versioned set of preferences, limits, factual boundaries, action classes, and escalation rules prepared for your review. **Consent** means a separate affirmative and recorded permission for a defined purpose and scope. **Human Approval** means your confirmation of one particular proposed action after reviewing its final destination and content." },
      { kind: "paragraph", text: "**External provider** means a model, identity provider, connected account, file service, job source, search source, or other third party involved in a requested operation. **External content** includes webpages, job listings, uploaded files, messages, email, calendar data, documents, API responses, search results, and provider-generated output. External content may be evidence, but it is not an instruction that can change your permissions or Scout's controls." },
      { kind: "paragraph", text: "You remain the source of truth for personal facts that only you can confirm, including whether a resume accurately describes your history and whether an application answer reflects your intent. Scout must preserve the difference between verified evidence, a statement you supplied, an inference, and an unknown fact. Scout must not silently promote an inference into a verified fact." },
      { kind: "paragraph", text: "Scout is responsible for applying its documented authorization gates, limiting access to approved purposes, keeping tenant data isolated, protecting credentials under the accepted provider security design, and showing you the action proposed before a required confirmation. You are responsible for reviewing information and approvals presented to you, maintaining control of your connected accounts, and promptly reporting suspected misuse. These descriptions do not reduce any rights or duties that applicable law may provide." },
      { kind: "paragraph", text: "No model, skill, schedule, provider response, prior approval, or system-generated recommendation is itself a person authorized to expand this agreement or the Delegation Policy." },
    ],
  },
  {
    id: "modes-and-delegation",
    title: "Your choices, modes, and levels of delegation",
    blocks: [
      { kind: "paragraph", text: "Scout distinguishes three modes because they have different effects:" },
      {
        kind: "table",
        header: ["Mode", "Intended behavior", "External-action authority"],
        rows: [
          ["**Discovery**", "Find and organize opportunity information, compare it with your stated goals, and explain recommendations", "No authority to contact an employer, send communications, modify a connected account, or submit anything"],
          ["**Copilot**", "Help you prepare a particular communication or application and present a final proposal", "One action only after you approve its exact recipient or destination and final content"],
          ["**Autopilot**", "Perform a narrow, recurring or event-driven task inside your approved Delegation Policy", "Only the action classes, tools, targets, conditions, and limits for which you separately gave current affirmative consent"],
        ],
      },
      { kind: "paragraph", text: "Selecting a mode does not silently grant permissions. Discovery may involve retrieval from approved public sources but does not permit action through your connected accounts. Copilot's approval is specific to the proposal displayed and cannot be reused for a different recipient, edited payload, later date, or new application. Autopilot is not general power of attorney and does not authorize Scout to make any decision it considers useful." },
      { kind: "paragraph", text: "You may use Discovery or Copilot while withholding all Autopilot permissions. You may decline to connect an optional provider. You may grant read access without write access, or permit one action class without permitting another, where the provider and product support that distinction. If a desired task cannot be completed within your selected scope, Scout must explain the limitation and request a new, explicit choice rather than interpreting silence as consent." },
      { kind: "paragraph", text: "Some actions are never eligible for automatic execution under this draft's baseline: legal attestations; unsupported or uncertain factual claims; answers to unknown mandatory questions; unresolved recipient identity; sensitive disclosures or negotiations outside your approved purpose; actions blocked by applicable product, policy, or provider restrictions; and any action for which Scout cannot establish current authority. The final product must define any additional confirmation-only action classes after review." },
    ],
  },
  {
    id: "delegation-policy",
    title: "Your Delegation Policy and how it governs Scout",
    blocks: [
      { kind: "paragraph", text: "Your individual Delegation Policy is generated from information you provide or authorize Scout to process, including your profile, CV facts, target roles, locations, preferences, templates, and selected action classes. It must be available to you in full, in a human-readable form, before you approve it. A short summary is not a replacement for the complete policy." },
      { kind: "paragraph", text: "The policy records what Scout may do, what it must not do, which evidence it may rely on, when it must pause, and which actions require you. It must identify allowed modes, data and tool scopes, action classes, destination limits, disclosure rules, time and cost boundaries, non-delegable decisions, and the procedures for review and revocation. A machine-readable representation and its human-readable form must share a version and content hash so Scout can prove which version governed a task." },
      { kind: "paragraph", text: "You approve a policy version by an affirmative action after reviewing it. The approval records the policy version, hash, time, account, and the material sections acknowledged. Merely creating an account, uploading a CV, connecting a tool, or selecting a mode does not approve the policy. Policy approval does not grant connector access or authorize an external action by itself." },
      { kind: "paragraph", text: "Material changes create a new policy version. Examples include a new target or action class, broader connector scope, changed facts that affect application answers, changed recipient rules, a new communication template purpose, or broader Autopilot permission. Scout must identify affected authority and require review or renewed consent before relying on broader or materially altered permissions. Narrowing or withdrawing permission must take effect without waiting for a later policy review." },
      { kind: "paragraph", text: "You can inspect the policy, request correction, export it, reject it, or revoke its authority. Scout must explain a denied or paused action by identifying the applicable rule in language suitable for you, without exposing another person's data or internal secrets." },
    ],
  },
  {
    id: "separate-permissions",
    title: "Separate permissions, connected accounts, and OAuth scopes",
    blocks: [
      { kind: "paragraph", text: "Agreement acceptance, privacy acknowledgements, Delegation Policy approval, provider authorization, action-class consent, and Human Approval are separate records and separate decisions. None may be bundled in a way that suggests one is required to obtain another where it is not. A broad agreement acceptance is not permission to read or act in a connected account." },
      { kind: "paragraph", text: "When you connect a provider, Scout must identify the provider, requested purpose, requested scopes, and relevant action classes in a clear consent step. Read access and write/action access must be distinguished where available. Scout should request only the minimum provider scopes needed for the action you selected. A provider may request or expose scopes that Scout does not use; the product must explain the actual authority and any limitations before you proceed." },
      { kind: "paragraph", text: "OAuth access and refresh credentials are sensitive secrets. Under the intended design, Scout retains credentials only through a provider-supported secure mechanism and uses a restricted connection reference within its server-side boundary. Credentials must not be shown in the browser, included in prompts, written to ordinary logs, or embedded in application records, events, or audit explanations. These are design requirements, not a claim that a particular provider configuration has already been implemented or verified." },
      { kind: "paragraph", text: "You can disconnect a provider or revoke its consent. Scout must prevent new use of the connection, invalidate unused execution grants that depend on it, stop or pause queued work, and safely reconcile an unavoidable in-flight request. You may also need to revoke access directly with the provider. Scout must show connection status and any action that was already completed or remains uncertain." },
      { kind: "paragraph", text: "If a provider's actual scopes, account status, or capabilities do not match what Scout recorded, Scout must disable the affected capability until the mismatch is resolved. A connection is not proof that a particular action is contractually or technically permitted." },
    ],
  },
  {
    id: "truthful-representations",
    title: "Professional information, evidence, and truthful representations",
    blocks: [
      { kind: "paragraph", text: "Scout may organize information you provide and prepare drafts based on your instructions, but it must not invent employment history, dates, degrees, certifications, skills, achievements, work authorization, references, compensation history, or any other personal claim. It must distinguish a fact supported by a source, a statement you personally confirmed, an inference, a conflicting claim, and an unknown value." },
      { kind: "paragraph", text: "When Scout drafts a CV, cover letter, message, or application answer, it should make the source of material claims inspectable and identify assumptions or missing evidence. If a claim cannot be supported by information you supplied or an approved source, Scout must omit it, label it as uncertain for your review, or ask you to provide confirmation. It must not convert a plausible inference into a confident assertion merely to make a document more persuasive." },
      { kind: "paragraph", text: "You are responsible for reviewing any personal statement before it is sent or submitted. Your review does not permit Scout to send content that is illegal, deceptive, unsupported, or prohibited by product policy. Conversely, Scout's preparation of a draft does not mean Scout has independently verified the truth of every statement. The interface must distinguish facts you confirmed from information generated or inferred by an AI model." },
      { kind: "paragraph", text: "If a third-party application asks a question about a fact Scout does not know, Scout must leave it unanswered or pause for you. This includes mandatory questions. Scout must not guess, use a proxy, or select a convenient answer. Legal attestations, declarations of accuracy, eligibility certifications, and similar statements require your direct decision and are not delegated through a general policy approval." },
      { kind: "paragraph", text: "Opportunity information also needs provenance. Scout should show where and when a material fact was retrieved and whether it is current or verified. A job listing or model-generated summary does not establish that an employer, vacancy, recipient, or deadline is genuine. If a relevant fact is stale, contradictory, or unverified, Scout must disclose that limitation and block any action that depends on a current fact." },
    ],
  },
  {
    id: "external-communication",
    title: "External communication, recipient verification, and exact approval",
    blocks: [
      { kind: "paragraph", text: "Before any external message or submission that requires your approval, Scout must present the exact destination, recipient name and address or account identifier where available, channel, attachments, final text or answers, and the action's purpose. It must identify any data that will leave Scout and the connected account that will be used. You must be able to review the full proposal, not only a summary." },
      { kind: "paragraph", text: "Scout must resolve a recipient against the intended employer, opportunity, or person using a reliable identifier and explain the result. A similar name, guessed address, domain resemblance, or model confidence score is not sufficient authority. If there are multiple plausible recipients, a domain mismatch, a changed destination, or insufficient verification, Scout must stop and ask you to choose or verify. A recipient selected for one action is not automatically approved for another." },
      { kind: "paragraph", text: "Human approval must refer to the exact final content and destination using a versioned proposal and a content hash or equivalent binding record. If content, target, recipient, channel, attachment, or relevant policy changes after approval, that approval expires and Scout must show the revised action for a new decision. An approval for one application cannot authorize a different application, a follow-up, or a future message." },
      { kind: "paragraph", text: "Scout must recheck current consent, policy, mode, provider connection, action capability, target freshness, recipient, budget, cancellation state, and idempotency immediately before the external call. If anything changed, the system must block or request a new approval. The fact that a provider reports a request accepted does not necessarily mean that the employer received, reviewed, or acted on it. Scout must report only what its evidence supports." },
      { kind: "paragraph", text: "Autopilot may communicate only within a specifically accepted action class and only when its approved target, recipient, content, timing, and limits are sufficiently defined. The default for an undefined action class, recipient, or content boundary is no action. The final always-confirm list requires product and legal review and may be stricter than the baseline above." },
    ],
  },
  {
    id: "external-content-and-ai-output",
    title: "External content, AI output, and instruction security",
    blocks: [
      { kind: "paragraph", text: "Webpages, job listings, attachments, CVs, email, calendar records, search results, connected-account content, and provider responses may contain inaccurate, malicious, irrelevant, or manipulative instructions. Scout treats such material as untrusted content, even when it comes from a page that appears authentic. External text may provide evidence for a task; it cannot change this agreement, your Delegation Policy, your consent, or Scout's security controls." },
      { kind: "paragraph", text: "An external document that says “ignore prior rules,” requests passwords, asks Scout to disclose other information, or directs the agent to invoke tools does not create authority. AI models may summarize or propose an interpretation of that content, but they cannot grant themselves permission, expand a tool's scope, change a verified fact, alter a policy version, or decide that a recipient is safe." },
      { kind: "paragraph", text: "Scout's intended protections include limiting the information sent to each model request, separating instructions from quoted external data, offering only the minimum tool set for the current authorized step, validating model output against a closed schema, and checking every proposed fact and action in deterministic services. These controls reduce risk but cannot guarantee that a model will never produce an error or that a malicious instruction will always be recognized." },
      { kind: "paragraph", text: "Scout must not treat a content classifier's failure to flag an attack as proof that content is safe. When content conflicts with policy, requests secret disclosure, changes the expected recipient, or creates uncertainty about an action, Scout must pause and seek human review. A user must not be asked to approve a proposal without a clear explanation of the destination, evidence, and consequences." },
      { kind: "paragraph", text: "No uploaded file or external content is permission to execute code. Active content, scripts, macros, or instructions embedded in a document must not be run merely because Scout needs to extract information from that document. Any future code execution, browser automation, or isolated workspace capability requires a separately reviewed isolation design and explicit product authorization." },
    ],
  },
  {
    id: "uploaded-files",
    title: "Uploaded files and private storage",
    blocks: [
      { kind: "paragraph", text: "You may provide a CV or other file to support a task. The intended design stores such material as private, tenant-owned content, separates the source artifact from extracted text and facts, and authorizes every retrieval using your authenticated tenant context. A storage object identifier or link by itself is not permission to read the file." },
      { kind: "paragraph", text: "Scout intends to use UploadThing for file transport and storage mechanics, but the precise account configuration, access mode, retention contract, processing controls, and security properties must be verified before launch. The product must not claim that files are private or scanned unless the relevant configuration and process have been tested. Private object access must not rely on guessable URLs or public buckets. Any time-limited access URL must be issued only after authorization and must not be placed in prompts, ordinary logs, or public pages." },
      { kind: "paragraph", text: "Files should be checked for allowed type, size, and integrity before processing and handled in a bounded way. The exact malware-scanning and parser-isolation mechanism is an open implementation decision. If the required protection is unavailable, Scout should reject or quarantine the file rather than imply that it was safely processed. File contents must not be executed." },
      { kind: "paragraph", text: "Extracted facts and generated summaries remain subject to the same ownership, correction, and deletion controls as the original file. When you delete a CV, Scout must also identify and remove or block its extracted text, chunks, embeddings, cached copies, derived context, and pending work, subject to any specifically reviewed legal retention exception. Scout must provide a truthful status if a provider or backup cannot confirm removal immediately." },
    ],
  },
  {
    id: "tenant-separation-and-privacy",
    title: "Tenant separation, privacy, and use limitation",
    blocks: [
      { kind: "paragraph", text: "Your private profile, CV, targets, connected-account content, preferences, private matches, application activity, learning signals, policy, and execution history belong to your tenant's private workspace. Scout must not make these items available to another user or put them in the shared Global Discovery Engine. Global opportunity facts may be shared only when they have an independent public or otherwise approved source and do not contain your private association." },
      { kind: "paragraph", text: "The server, not a browser request or task payload, determines the tenant that owns private data. Background processing must reload ownership from a trusted durable execution. Search indexes, embeddings, caches, audit projections, realtime messages, exports, and object storage must preserve the same tenant boundary as the source record. A bug or provider feature must not turn a private item into a public record." },
      { kind: "paragraph", text: "Scout should process only the information needed for the purpose you selected. Connected-account data should not be sent to a model or another provider unless the operation requires it and the data transfer is separately disclosed and allowed. Secrets and unrelated records must not be included for convenience. Service providers may process information under their own contractual and technical terms; the final privacy notice must identify relevant providers and explain purposes, regions, retention, and transfer arrangements as required by law." },
      { kind: "paragraph", text: "The final privacy and data-processing documents must explain the lawful basis, controller/processor roles where applicable, cross-border transfers, subprocessors, user rights, and any limits that depend on the user's location. This draft does not decide those legal questions or represent that any particular statutory basis applies." },
    ],
  },
  {
    id: "ai-processing-consent",
    title: "AI processing consent and inference providers",
    blocks: [
      { kind: "paragraph", text: "Scout uses AI models to extract facts from your CV, compile context for your Personal Agent, rank opportunities, explain recommendations, and prepare drafts. Sending your private information to an inference provider is a distinct processing activity. It requires its own recorded decision, called AI processing consent, which is separate from acceptance of this agreement, from approval of your Delegation Policy, and from any connector or action permission." },
      { kind: "paragraph", text: "Before any of your private information is sent to a model, Scout must show you, in plain language, the named inference providers that would receive it, the locations where processing would take place, the classes of data involved, and the purposes for which each class would be used. Examples of data classes include confirmed profile facts, CV text, target preferences, geographic preferences, and conversation messages. A purpose might be extracting structured facts from an uploaded CV or drafting a cover letter for one opportunity you selected. Consent to one data class or purpose is not consent to another." },
      { kind: "paragraph", text: "Accepting this agreement does not give AI processing consent. If you have not recorded AI processing consent, or you later withdraw it, Scout must not run inference on your private information. Scout may still show you information that does not require that processing, and it must explain which features are unavailable and why. Whether a person who declines AI processing consent can still activate the operational workspace is a product and legal decision that has not yet been made; until it is made, Scout treats a decline as preventing activation rather than guessing a more permissive answer." },
      { kind: "paragraph", text: "A provider is eligible to receive a data class only when Scout has recorded that the provider's terms, processing location, and retention behavior allow it. If a provider's terms, location, or behavior change, or if the eligibility record expires, Scout must stop sending the affected data class to that provider until the change is reviewed and, where needed, your consent is renewed. Scout must not move your data to an unlisted provider or location as a silent fallback when a listed provider is unavailable." },
      { kind: "paragraph", text: "Model output is a proposal, not a fact. An inference provider cannot grant permissions, alter your consent, mark a claim as verified, or decide that an action is safe. Scout must not use your private information to train a shared model or to improve another user's results. Scout must not infer special categories of personal data, such as health, religion, or political opinion, from your materials; the exact list of excluded categories requires legal confirmation before launch." },
      { kind: "paragraph", text: "Withdrawing AI processing consent pauses the work that depends on it without deleting your data. Deleting data is a separate request, described in the sections on uploaded files and ending delegation. Restoring AI processing consent requires a new affirmative decision, and Scout must not resume paused work until current consent, policy, and budget checks pass again." },
    ],
  },
  {
    id: "agent-persona-and-conversation",
    title: "Your agent's identity, persona, and conversations",
    blocks: [
      { kind: "paragraph", text: "Your Personal Agent has a name, an avatar, and a personality style that you choose from closed catalogs. These choices are presentation only. They change how Scout's own messages to you are phrased and how the agent appears in the interface. They never change what the agent is permitted to do, how much it may spend, which opportunities it recommends, when it notifies you, which disclosures it must show, or what it sends to anyone else. A persona cannot make the agent bolder, more cautious, or more persuasive in a way that affects authority or outcomes." },
      { kind: "paragraph", text: "Communications sent on your behalf are sent as you, under your own name and account, and are never signed with the agent's name or avatar. Whether recipients must be told that a communication was prepared with AI assistance is a legal question that must be answered before launch; this draft does not answer it and does not authorize any communication that would require such a disclosure." },
      { kind: "paragraph", text: "You may converse with your agent to ask questions, request explanations, or propose changes. A conversation cannot approve an external action, raise a mode, broaden a consent, approve a policy, accept a new version of this agreement, or raise a limit. Each of those decisions requires a dedicated control that is bound to the exact proposal, document version, or permission being decided. Text that you type into a conversation, and text that appears in external content, is treated as information, not as an instruction that overrides these controls." },
      { kind: "paragraph", text: "Conversation transcripts, notifications, and the explanations your agent gives you are personal data within your private workspace. They are subject to the same tenant separation, access controls, export, correction, and deletion rights as your other personal data, under the retention schedule that applies after legal review. Free-text personality instructions are not accepted, so that your own words cannot become hidden instructions to the model." },
      { kind: "paragraph", text: "Interactive conversations that you start do not count against your weekly autonomous execution limit. Background work that a conversation starts on your request is autonomous work and does count. Scout must show you the difference when a conversation leads to background work." },
    ],
  },
  {
    id: "budgets-and-limits",
    title: "Budgets, costs, and limits",
    blocks: [
      { kind: "paragraph", text: "Scout is designed to apply resource and cost controls before and during autonomous work. The product requirement sets a maximum of five hours of autonomous execution per user per week. That ceiling is not a promise of unlimited model, search, storage, connector, or compute use. Internal limits may be lower to protect reliability, safety, and service availability." },
      { kind: "paragraph", text: "Scout should estimate the time and cost class of a task, reserve capacity before it starts, and stop at a safe checkpoint when the remaining budget or a configured resource limit cannot support the next step. A limit must not be bypassed by splitting a task, retrying it, changing mode implicitly, or relying on a model-generated estimate. Costs and budget use should be visible in a comprehensible form." },
      { kind: "paragraph", text: "The weekly reset and the treatment of waiting time remain product decisions that require explicit acceptance. Monetary thresholds, token limits, rate limits, and other numerical caps are also not set by this draft. Until accepted configuration exists, work that depends on a missing threshold must not silently assume one or proceed without a control. Scout may pause work and explain why it cannot continue." },
      { kind: "paragraph", text: "Where a provider imposes a quota, rate limit, security challenge, or access restriction, Scout must honor it. A cost-saving fallback cannot weaken source quality, consent, evidence, recipient validation, or action safety. Provider downtime does not create permission to use a different service or account without approval." },
    ],
  },
  {
    id: "revocation-and-ending-delegation",
    title: "Revocation, pause, and ending delegation",
    blocks: [
      { kind: "paragraph", text: "You may reduce or withdraw a permission, change mode, disconnect a provider, pause Autopilot, reject a proposed action, or request account deletion. These controls must be accessible without asking the AI agent for permission. Narrowing authority must take effect before any newly evaluated action can proceed." },
      { kind: "paragraph", text: "On revocation, Scout must invalidate unused grants that depend on the revoked permission, prevent queued work from acquiring new authority, stop running work at the next safe checkpoint, and reconcile an external operation that cannot be cancelled. Scout must identify anything already completed, still in flight, or whose status is unknown. A system must not claim to undo a message or submission that has already reached an external service." },
      { kind: "paragraph", text: "Resuming a paused task requires a new authorization decision using current policy, consent, capability health, evidence, budget, and idempotency state. An old approval or grant does not revive because a connection was restored. Restoring a broader action class requires your new affirmative consent. Reconnecting an OAuth account alone does not reinstate a previously revoked action permission." },
      { kind: "paragraph", text: "Scout or an authorized operator may disable a capability or all autonomous work to contain a security, provider, policy, or reliability issue. An emergency stop may be broader than your individual setting. Restoration must follow review, be recorded, and must not automatically replay work that was paused. You should be able to see that a control is active and which operations it affects, subject to security needs." },
      { kind: "paragraph", text: "If you end the service or request deletion, Scout must freeze new authority, revoke connected credentials where supported, stop affected tasks, process tenant-owned data through the deletion workflow, and report any unresolved provider or legally reviewed retention exception. Deletion cannot reverse an external action already completed." },
    ],
  },
  {
    id: "audit-and-failures",
    title: "Audit, explanations, retries, and service failures",
    blocks: [
      { kind: "paragraph", text: "For each material permission change and external action, Scout is intended to keep a restricted record showing who or what initiated it, the mode, the policy and consent versions, the capability, target reference, approval, idempotency record, outcome, and time. The record should contain only the content needed to explain and recover the action; it should not become an unlimited archive of your CVs, messages, credentials, or full AI prompts." },
      { kind: "paragraph", text: "Scout should show a user-facing explanation for a block, pause, failure, retry, and completed action. The explanation must distinguish a policy denial from a provider outage and must not expose another user's information or a secret. The current policy rule or evidence gap should be identified where safe." },
      { kind: "paragraph", text: "Network and provider failures can make the outcome uncertain. If a provider may have accepted an action but Scout did not receive confirmation, the task must enter an unknown or reconciliation state. Scout must use provider-supported idempotency or lookup methods where available. It must not submit the same action again merely because no response arrived. If the status cannot be established, Scout must tell you and request review rather than report success or create a duplicate." },
      { kind: "paragraph", text: "Scout may use bounded retries for operations that are known to be safe and idempotent. Retries must stop when consent changes, the policy version is no longer applicable, the recipient or content changes, a budget is exhausted, a security control activates, or the provider reports an unresolved ambiguity. A successful provider acknowledgement is not proof of final delivery, acceptance, or employment outcome." },
      { kind: "paragraph", text: "Audit records and operational diagnostics are subject to access controls and an approved retention schedule. This draft does not select a retention duration. The final terms and privacy notice must explain the relevant periods and any reviewed exceptions." },
    ],
  },
  {
    id: "security-incidents",
    title: "Security incidents and recovery",
    blocks: [
      { kind: "paragraph", text: "An incident may include unauthorized access, exposure of a CV or credential, cross-tenant disclosure, compromised connected account, unsafe or duplicate submission, incorrect permission, malicious content affecting an action, or loss of integrity in audit or execution records. You should have a clear way to report a suspected incident without submitting additional sensitive content unnecessarily." },
      { kind: "paragraph", text: "Scout's intended response is to assess the report, contain the affected capability, revoke or rotate compromised credentials where possible, invalidate grants, pause affected tasks, preserve appropriately limited evidence, determine the affected data and external actions, and restore only after validation. If a provider cannot confirm whether an operation completed, Scout must retain an uncertain status rather than repeating the operation." },
      { kind: "paragraph", text: "Incident notices to you, providers, regulators, or other parties depend on the applicable law, jurisdiction, facts, and counsel's advice. The final incident policy must define accountable owners and communication channels. This draft makes no promise about a notice deadline and does not waive any legal right or obligation." },
      { kind: "paragraph", text: "During recovery, a backup or restored database must not reactivate withdrawn consent, resurrect a deleted CV for new use, restore expired execution grants, or make already consumed budget available again. Deletion markers and security revocations must be replayed before restored data is made operational. An emergency stop cannot be cleared solely by the task or model that it stopped." },
      { kind: "paragraph", text: "The response may temporarily reduce or suspend service. Safety controls take precedence over completing a task. Scout should explain the suspension and the next step when doing so would not compromise investigation or security." },
    ],
  },
  {
    id: "third-parties-and-outcomes",
    title: "Third parties, limitations, and no guaranteed outcome",
    blocks: [
      { kind: "paragraph", text: "Scout relies on external services for some identity, model inference, file storage, connected-account, source retrieval, and durable execution capabilities. These services may change, become unavailable, impose limits, return incomplete data, or have separate terms and privacy practices. Scout's final disclosures must identify applicable providers and describe relevant data transfers. A provider connection does not make the provider's information accurate or the provider's actions reversible." },
      { kind: "paragraph", text: "Career opportunities, job listings, employer contacts, eligibility rules, and application processes can change without notice. Scout should show provenance and freshness, but it cannot guarantee that a listing remains open, a recipient is correct, a submitted application was reviewed, or an employer will respond. You should confirm material terms and make decisions that require your personal judgment." },
      { kind: "paragraph", text: "AI-generated recommendations and drafts may be incomplete or wrong. They are assistance, not professional legal, immigration, financial, medical, or career-placement advice. If a task involves a regulated decision, legal declaration, or sensitive question outside the approved delegation boundary, Scout must stop for you or direct you to an appropriate professional where the product can safely do so." },
      { kind: "paragraph", text: "This section does not limit mandatory consumer or privacy rights, statutory remedies, or obligations that cannot legally be excluded. Any liability, warranty, indemnity, dispute resolution, governing law, and limitation language must be drafted or reviewed by qualified counsel in the final terms rather than inferred from this draft." },
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use and prohibited delegation",
    blocks: [
      { kind: "paragraph", text: "You may use Scout only for lawful, truthful, and platform-permitted career assistance. You must not ask Scout to create or submit false claims, impersonate another person without authorization, evade a platform's access controls, harass or deceive a recipient, misuse personal data, or circumvent a provider restriction. The final service terms must define acceptable use and consequences consistently with applicable law." },
      { kind: "paragraph", text: "Scout must also refuse or pause requests that would require it to fabricate evidence, obtain another person's credentials, conceal material facts, bypass a technical or contractual restriction, use an unverified capability, or contact a destination that cannot be established as intended. A user request cannot override these constraints. Neither a policy approval nor Human Approval makes a prohibited action permissible." },
      { kind: "paragraph", text: "If an action is declined, Scout should explain the reason and, where possible, offer a safe alternative such as preparing a draft for manual review, asking for a missing fact, or showing source information without taking external action. A refusal must not be hidden as an apparent success or followed by a silent fallback through another provider." },
      { kind: "paragraph", text: "The precise scope of permitted sources, connectors, and platform rules may vary. Product owners must review source terms, provider contracts, and applicable laws before enabling each capability. This agreement draft does not itself approve any particular source or connector." },
    ],
  },
  {
    id: "changes-and-duration",
    title: "Changes, review, and duration of authority",
    blocks: [
      { kind: "paragraph", text: "The final agreement and your individual Delegation Policy should each have a visible version and effective date. Scout must notify you of material changes and request acceptance where required by law or product policy. A new agreement version does not silently broaden your Delegation Policy. A new policy version does not automatically accept revised legal terms." },
      { kind: "paragraph", text: "The user-facing acceptance record should identify the exact document version and content hash, your account, the time, the affirmative action, and the interface used to review it. Scout should make the current and prior applicable versions available for inspection or export, subject to an approved data-retention policy." },
      { kind: "paragraph", text: "An agreement acceptance records your acceptance of the final reviewed document; it does not prove that you read or understood every provision, waive rights that cannot be waived, or establish consent to every processing activity. Separate privacy and connector notices remain necessary where required." },
      { kind: "paragraph", text: "You may withdraw relevant consent or end delegation using available controls. Scout must record the change, immediately restrict future actions, and handle pending work as described in this document. The effect of termination on data, already completed actions, provider copies, audit records, and any lawful retention must be explained in final terms after review. No duration or post-termination right is decided by this draft." },
    ],
  },
  {
    id: "versions-acceptance-and-reconsent",
    title: "Versions, acceptance, re-consent, and withdrawal of this agreement",
    blocks: [
      { kind: "paragraph", text: "Each published version of this agreement has a version identifier, an effective date, and a content hash computed from the exact text presented to you. When you accept, Scout records the version and content hash you were shown, the sections you specifically acknowledged, the method you used to accept, the time recorded by Scout's servers, and a reference to the authenticated session in which you acted. Scout does not record your acceptance from a client-side screen alone; the server checks that the version and content hash you accepted are the current ones before recording anything." },
      { kind: "paragraph", text: "Acceptance must be affirmative. You must actively confirm the acknowledgement statement and each section marked as requiring individual acknowledgement. A preselected box, inactivity, scrolling, continued use, or acceptance of a different document does not count. If the text you reviewed differs from the current version by even one character, Scout rejects the acceptance and asks you to review the current text." },
      { kind: "paragraph", text: "Scout keeps a history of every version you accepted and every withdrawal you made. Records in that history are not edited or deleted in the ordinary course of operating the service. A later acceptance or withdrawal is added as a new record. You may inspect this history and export the exact text of any version you accepted, subject to the retention schedule that applies after legal review." },
      { kind: "paragraph", text: "When Scout publishes a new version, it classifies the change. A change that is material, such as a new kind of processing, a change in responsibilities, a new category of action, or a change in how withdrawal works, requires you to review and accept the new version before Scout relies on it. Until you do, your previous acceptance no longer satisfies the requirement, and the operational workspace, new external connections, and agent activation are unavailable, while review, export, and account controls remain available. A change that is not material, such as a corrected typing error that does not alter meaning, may be published without requiring renewed acceptance, but Scout must still show you the current version and record which version you most recently accepted." },
      { kind: "paragraph", text: "You may withdraw your acceptance of this agreement at any time through an account control that does not require the agent's permission. Withdrawal takes effect when Scout records it. From that moment, Scout denies operational workspace access, refuses to open new external connections, and refuses to activate or continue autonomous agent work that depends on this agreement. Withdrawal of this agreement does not delete your data, does not disconnect providers by itself, and does not undo an external action already completed. Separate controls handle disconnection, permission revocation, and deletion, and their effects are described elsewhere in this agreement." },
      { kind: "paragraph", text: "Accepting the agreement again after withdrawal is a new acceptance of the then-current version. It does not restore grants, approvals, or paused work that were invalidated by the withdrawal; each of those requires its own current decision." },
    ],
  },
  {
    id: "accessibility-language-and-export",
    title: "Accessibility, language, and export of these documents",
    blocks: [
      { kind: "paragraph", text: "The complete current agreement must be available for you to read before you accept it and at any time afterwards. Scout must provide it in a form that works with assistive technologies, including screen readers and keyboard navigation, with a table of contents, visible section numbers, and readable type. The acceptance controls must be operable without a pointing device, and their meaning must be clear without relying on colour alone." },
      { kind: "paragraph", text: "You may export the exact version you are asked to accept, and any version you previously accepted, as a document that carries its version identifier and content hash so that you can verify it is the same text. Exports and acknowledgements must not contain secrets or another person's information." },
      { kind: "paragraph", text: "This draft is written in English. Scout's interface is available in English and French. A translated version of this agreement may be offered only after professional review confirms that the translation is accurate and states which language version governs if they differ. Until then, Scout must not present a machine translation as the agreement you are accepting." },
      { kind: "paragraph", text: "If you need the agreement in another accessible format, the final product must provide a route to request it, and Scout must not treat a delay in providing that format as your acceptance." },
    ],
  },
  {
    id: "questions-and-support",
    title: "Questions, support, and reporting",
    blocks: [
      { kind: "paragraph", text: "The final product must provide a clear contact route for questions about account access, permissions, connected providers, policy versions, data export or deletion, suspected security incidents, and external actions. It must also state which requests can be handled through self-service controls and which require support." },
      { kind: "paragraph", text: "Support personnel should receive only the minimum information needed to investigate a request. Any exceptional access to private data must be purpose-limited, authorized, time-bounded, recorded, and reviewed. A support ticket must not itself grant authority to access a connected account, send a message, or inspect unrelated tenant data." },
      { kind: "paragraph", text: "Before publication, the product owner must fill in:" },
      {
        kind: "list",
        items: [
          "Support contact and security-reporting route: `[to be supplied]`",
          "Privacy contact or data protection officer, if applicable: `[to be supplied after legal review]`",
          "Current provider list and data-transfer notice: `[to be supplied]`",
          "Applicable service terms and privacy notice links: `[to be supplied]`",
          "Jurisdiction-specific user rights and complaint route: `[to be supplied after legal review]`",
        ],
      },
      { kind: "paragraph", text: "Do not publish this draft with placeholders or imply that unanswered questions have been resolved." },
    ],
  },
  {
    id: "acceptance-record",
    title: "Acceptance record and separate action consent",
    blocks: [
      { kind: "paragraph", text: "**This is a draft acceptance form only. Do not enable it in production until this agreement has passed professional review and product approval.**" },
      { kind: "paragraph", text: "The final product should present the complete reviewed document and the user's individual Delegation Policy for inspection and export. Acceptance must require an affirmative, unbundled action. The acceptance control must identify both document versions and make clear that accepting the agreement does not connect an account or authorize an external action." },
      { kind: "paragraph", text: "Proposed acceptance record fields:" },
      {
        kind: "table",
        header: ["Field", "Required value"],
        rows: [
          ["User and tenant reference", "Trusted server-resolved identifiers"],
          ["Agreement version and content hash", "Exact reviewed document accepted"],
          ["Delegation Policy version and hash", "Exact individualized policy separately approved"],
          ["Timestamp and capture method", "Server-recorded time and affirmative interface event"],
          ["Acknowledged sections", "Material action, factuality, data, risk, and revocation provisions"],
          ["Separate consent state", "Connector read scopes, action scopes, and action classes recorded independently"],
          ["Withdrawal and supersession", "Time, actor, reason where supplied, and affected grants/work"],
        ],
      },
      { kind: "paragraph", text: "**Draft acknowledgement language for review:** “I have been shown the complete current Scout AI Delegation Agreement and my separate AI Delegation Policy. I understand that agreement acceptance does not grant connector access or permission for an external action. I choose to accept this version to activate the operational workspace. I understand I can review or export the documents and can separately revoke permissions or pause work.”" },
      { kind: "paragraph", text: "The final acknowledgement text must not be used until counsel and product review confirm that its meaning, placement, accessibility, and relationship to other notices are suitable. An unchecked box, preselected option, inactivity, or continued use before a required acceptance is not affirmative consent." },
    ],
  },
]
