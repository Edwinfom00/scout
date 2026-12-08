import type { AiProcessingDisclosure, LegalDocumentSection } from "@/modules/consent/@types"

export const AI_PROCESSING_NOTICE_0_1_0_DRAFT_SECTIONS: readonly LegalDocumentSection[] = [
  {
    id: "scope-and-status",
    title: "What this notice covers",
    blocks: [
      { kind: "paragraph", text: "This notice explains when Scout would send your private professional information to an AI model, what would be sent, to whom, where it would be processed, and why. It asks for one decision: whether you allow that processing." },
      { kind: "paragraph", text: "This decision is separate from the base privacy notice, the AI Delegation Agreement, your delegation policy, connected accounts, and permission to act for you. Allowing AI processing does not let Scout contact anyone, apply for anything, or use a connected account." },
    ],
  },
  {
    id: "when-ai-is-used",
    title: "When Scout uses AI",
    blocks: [
      { kind: "paragraph", text: "Scout uses rules and stored, confirmed facts first. It calls an AI model only for work that cannot be done without one, such as reading an uploaded CV, comparing an opportunity with your profile, or preparing a draft you asked for. Each call receives only the information that task needs." },
      { kind: "paragraph", text: "Scout does not run any AI processing of your private information today. This decision is recorded now so that no such processing can start later without it." },
    ],
  },
  {
    id: "information-sent",
    title: "Information that would be sent",
    blocks: [
      {
        kind: "table",
        header: ["Data class", "What it contains"],
        rows: [
          ["Profile facts", "Your roles, employers, dates, skills, education, and other facts in your professional profile"],
          ["CV text", "The text of a CV you upload or a CV Scout prepares from your confirmed facts"],
          ["Target preferences", "The roles, seniority, employment types, compensation, and exclusions you set"],
          ["Geographic preferences", "The places you want to work, remote rules, and excluded locations"],
          ["Conversation messages", "What you write to your agent and its replies"],
        ],
      },
      { kind: "paragraph", text: "Scout does not send passwords, sign-in tokens, connected-account credentials, payment details, or information about other users." },
    ],
  },
  {
    id: "purposes",
    title: "Why it would be sent",
    blocks: [
      {
        kind: "list",
        items: [
          "**Profile extraction:** turning an uploaded CV or your answers into structured facts that you review and confirm.",
          "**Opportunity ranking:** comparing opportunities with your confirmed profile and targets, and explaining the result.",
          "**Document drafting:** preparing CVs, letters, and messages that you review before anything is sent.",
          "**Agent conversation:** letting your agent understand and answer what you write to it.",
        ],
      },
      { kind: "paragraph", text: "Scout does not send your information for any purpose not listed here, and Scout itself does not use it to train models." },
    ],
  },
  {
    id: "providers-and-locations",
    title: "Providers and processing locations",
    blocks: [
      {
        kind: "table",
        header: ["Provider", "Processing location", "Data classes"],
        rows: [
          ["DeepSeek", "People's Republic of China", "Profile facts, CV text, target preferences, geographic preferences, conversation messages"],
        ],
      },
      { kind: "paragraph", text: "**Review pending.** DeepSeek's data-processing terms, retention behavior, training use for developer applications, and the cross-border transfer have not yet been reviewed and accepted for Scout. Until that review is accepted, this notice cannot be offered outside development, and no private information is sent to DeepSeek." },
      { kind: "paragraph", text: "Each request carries a pseudonymous identifier that contains no personal information. Scout does not enable the provider's own web search, web fetch, or file-parsing features, and does not route requests through any other intermediary. Scout never moves your information to an unlisted provider or location as a fallback." },
    ],
  },
  {
    id: "your-choice",
    title: "Your choice",
    blocks: [
      {
        kind: "list",
        items: [
          "**Allow:** Scout may send the listed data classes to the listed provider for the listed purposes, once that provider's review is accepted.",
          "**Decline:** no AI processing of your private information takes place. Your decision is recorded. Your agent cannot work without AI processing, so a declined decision is expected to prevent activation; you can still export or delete your information.",
          "**Change your mind:** you can change this decision at any time. A new decision is recorded alongside the earlier one, which is kept as history.",
        ],
      },
      { kind: "paragraph", text: "If the providers, locations, data classes, or purposes change, Scout asks you to decide again before any processing under the new terms." },
    ],
  },
  {
    id: "open-points",
    title: "Points still to be confirmed",
    blocks: [
      {
        kind: "list",
        items: [
          "[Controller identity and contact point]",
          "[Launch jurisdictions and the legal basis relied on in each]",
          "[Provider retention period and training-use terms for developer applications]",
          "[Cross-border transfer mechanism]",
          "[Retention period for AI processing decision records]",
        ],
      },
    ],
  },
]

export const AI_PROCESSING_NOTICE_0_1_0_DRAFT_DISCLOSURE: AiProcessingDisclosure = {
  providers: [
    {
      providerKey: "deepseek",
      processingLocation: "CN",
      dataClasses: [
        "profile_facts",
        "cv_text",
        "target_preferences",
        "geographic_preferences",
        "conversation_messages",
      ],
    },
  ],
  purposes: ["profile_extraction", "opportunity_ranking", "document_drafting", "agent_conversation"],
}
