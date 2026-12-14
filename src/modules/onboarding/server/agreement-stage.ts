import "server-only"
import type { ConsentError, LegalConsentStatus, LegalDocumentBlock, LegalDocumentVersion } from "@/modules/consent/@types"
import type {
  AgreementAcceptanceView,
  AgreementStageError,
  AgreementStageOverview,
  AgreementStageState,
  BaseNoticeDocument,
} from "@/modules/onboarding/@types"
import { toAgreementState } from "@/modules/onboarding/server/onboarding-progress"

export const CONSENT_TO_AGREEMENT_ERRORS: Record<ConsentError, AgreementStageError> = {
  invalid_input: "invalid_input",
  unauthenticated: "unauthenticated",
  document_unavailable: "agreement_unavailable",
  version_not_current: "agreement_changed",
  content_hash_mismatch: "agreement_changed",
  acknowledgements_incomplete: "acknowledgements_incomplete",
  nothing_to_revoke: "invalid_input",
  consent_store_unavailable: "store_unavailable",
}

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu

function wordsIn(text: string) {
  return text.match(WORD)?.length ?? 0
}

function blockWords(block: LegalDocumentBlock): number {
  if (block.kind === "paragraph") return wordsIn(block.text)
  if (block.kind === "list") return block.items.reduce((total, item) => total + wordsIn(item), 0)
  return [block.header, ...block.rows].flat().reduce((total, cell) => total + wordsIn(cell), 0)
}

export function agreementWordCount(document: Pick<LegalDocumentVersion, "sections">): number {
  return document.sections.reduce(
    (total, section) => total + wordsIn(section.title) + section.blocks.reduce((sum, block) => sum + blockWords(block), 0),
    0,
  )
}

function toAcceptanceView(status: LegalConsentStatus | undefined): AgreementAcceptanceView | null {
  const acceptance = status?.acceptance
  if (!acceptance || acceptance.revocation) return null
  return {
    version: acceptance.documentVersion,
    contentHash: acceptance.contentHash,
    isDraft: acceptance.documentStatus === "draft",
    acknowledgedSectionIds: acceptance.acknowledgedSectionIds,
    acceptedAt: acceptance.acceptedAt,
  }
}

export function agreementStageStateOf(
  status: LegalConsentStatus | undefined,
  document: LegalDocumentVersion | null,
): AgreementStageState {
  if (document === null) return "unavailable"
  return toAgreementState(status?.state ?? "not_accepted")
}

export function toAgreementStageOverview(
  status: LegalConsentStatus | undefined,
  document: LegalDocumentVersion | null,
  toDocument: (document: LegalDocumentVersion) => BaseNoticeDocument,
): AgreementStageOverview {
  const state = agreementStageStateOf(status, document)
  return {
    state,
    document: document && toDocument(document),
    acceptance: state === "accepted" ? toAcceptanceView(status) : null,
    wordCount: document ? agreementWordCount(document) : 0,
  }
}
