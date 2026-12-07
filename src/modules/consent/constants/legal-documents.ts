import type { LegalDocumentKind, LegalDocumentVersion } from "@/modules/consent/@types"
import { AI_DELEGATION_AGREEMENT_0_1_0_DRAFT_SECTIONS } from "@/modules/consent/constants/agreements/ai-delegation-agreement-0-1-0-draft"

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

export const LEGAL_DOCUMENT_REGISTRY: Record<LegalDocumentKind, readonly LegalDocumentVersion[]> = {
  ai_delegation_agreement: AI_DELEGATION_AGREEMENT_VERSIONS,
}
