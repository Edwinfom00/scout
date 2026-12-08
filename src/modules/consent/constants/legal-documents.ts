import type {
  AiProcessingDisclosure,
  AiProcessingNoticeVersion,
  LegalDocumentKind,
  LegalDocumentVersion,
} from "@/modules/consent/@types"
import { AI_DELEGATION_AGREEMENT_0_1_0_DRAFT_SECTIONS } from "@/modules/consent/constants/agreements/ai-delegation-agreement-0-1-0-draft"
import {
  AI_PROCESSING_NOTICE_0_1_0_DRAFT_DISCLOSURE,
  AI_PROCESSING_NOTICE_0_1_0_DRAFT_SECTIONS,
} from "@/modules/consent/constants/notices/ai-processing-notice-0-1-0-draft"
import { BASE_PRIVACY_NOTICE_0_1_0_DRAFT_SECTIONS } from "@/modules/consent/constants/notices/base-privacy-notice-0-1-0-draft"

const AI_DELEGATION_AGREEMENT_DRAFT_PREAMBLE = [
  {
    kind: "paragraph",
    text: "**Professional legal, privacy, security, and product review is required before publication, signature, or reliance.** This draft is not represented as a contract, a complete privacy notice, a data-processing agreement, or a waiver of rights. It contains placeholders and design choices that require review for the jurisdictions and providers in which Scout may operate.",
  },
  {
    kind: "paragraph",
    text: "This draft is designed to accompany the separate, individualized AI Delegation Policy. It is not itself that policy and does not authorize any particular connector, action, or disclosure.",
  },
  {
    kind: "paragraph",
    text: "**Proposed canonical export:** accessible A4 or US Letter document, readable type and margins, with a table of contents, version identifier, and at least ten rendered pages. Page layout and exact word-count test require approval of the canonical renderer. Do not treat this Markdown source as having passed that rendering test.",
  },
] as const

export const AI_DELEGATION_AGREEMENT_VERSIONS: readonly LegalDocumentVersion[] = [
  {
    kind: "ai_delegation_agreement",
    version: "0.1.0-draft",
    title: "Scout AI Delegation Agreement",
    status: "draft",
    language: "en",
    effectiveAt: null,
    approval: null,
    reconsent: "required",
    contentHash: "16256da6bcd9687e320269e7fc75724b28cb277914504b10993fee1322140537",
    requiredAcknowledgements: [
      "modes-and-delegation",
      "separate-permissions",
      "truthful-representations",
      "tenant-separation-and-privacy",
      "ai-processing-consent",
      "revocation-and-ending-delegation",
      "versions-acceptance-and-reconsent",
    ],
    preamble: AI_DELEGATION_AGREEMENT_DRAFT_PREAMBLE,
    sections: AI_DELEGATION_AGREEMENT_0_1_0_DRAFT_SECTIONS,
  },
]

const BASE_PRIVACY_NOTICE_DRAFT_PREAMBLE = [
  {
    kind: "paragraph",
    text: "**Professional legal and privacy review is required before publication or reliance.** This draft describes the processing Scout performs today. It names placeholders that must be supplied, and it is not a complete privacy notice for any jurisdiction.",
  },
] as const

export const BASE_PRIVACY_NOTICE_VERSIONS: readonly LegalDocumentVersion[] = [
  {
    kind: "privacy_notice",
    version: "0.1.0-draft",
    title: "Scout Base Privacy Notice",
    status: "draft",
    language: "en",
    effectiveAt: null,
    approval: null,
    reconsent: "required",
    contentHash: "86a1d9b7742a5d823fbd0932da8d47a1527a850de931870a569e7a51b41e7059",
    requiredAcknowledgements: ["information-we-collect", "how-we-use-information", "service-providers"],
    preamble: BASE_PRIVACY_NOTICE_DRAFT_PREAMBLE,
    sections: BASE_PRIVACY_NOTICE_0_1_0_DRAFT_SECTIONS,
  },
]

export const LEGAL_DOCUMENT_REGISTRY: Record<LegalDocumentKind, readonly LegalDocumentVersion[]> = {
  ai_delegation_agreement: AI_DELEGATION_AGREEMENT_VERSIONS,
  privacy_notice: BASE_PRIVACY_NOTICE_VERSIONS,
}

const AI_PROCESSING_NOTICE_DRAFT_PREAMBLE = [
  {
    kind: "paragraph",
    text: "**Professional legal and privacy review is required before publication or reliance.** This draft names an inference provider whose data-processing and cross-border review is not accepted. It cannot be offered outside development until that review and the notice text are accepted.",
  },
] as const

export const AI_PROCESSING_NOTICE_VERSIONS: readonly AiProcessingNoticeVersion[] = [
  {
    kind: "ai_processing_notice",
    version: "0.1.0-draft",
    title: "Scout AI Processing Notice",
    status: "draft",
    language: "en",
    effectiveAt: null,
    approval: null,
    reconsent: "required",
    contentHash: "439d7a91af518e5bd1dd4b2daaf28cdd626a048d29e21b4fc58c8bc83f29a04c",
    requiredAcknowledgements: ["information-sent", "providers-and-locations", "your-choice"],
    preamble: AI_PROCESSING_NOTICE_DRAFT_PREAMBLE,
    sections: AI_PROCESSING_NOTICE_0_1_0_DRAFT_SECTIONS,
  },
]

export const AI_PROCESSING_DISCLOSURES: Readonly<Record<string, AiProcessingDisclosure>> = {
  "0.1.0-draft": AI_PROCESSING_NOTICE_0_1_0_DRAFT_DISCLOSURE,
}
