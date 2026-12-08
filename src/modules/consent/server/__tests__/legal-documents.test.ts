import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { LEGAL_DOCUMENT_LIMITS } from "@/modules/consent/constants/consent"
import { LEGAL_DOCUMENT_REGISTRY } from "@/modules/consent/constants/legal-documents"
import {
  computeLegalDocumentHash,
  countSubstantiveWords,
  renderLegalDocumentMarkdown,
} from "@/modules/consent/server/legal-document-render"

const versions = Object.values(LEGAL_DOCUMENT_REGISTRY).flat()

describe("legal document registry", () => {
  it.each(versions.map((version) => [`${version.kind}@${version.version}`, version] as const))(
    "%s keeps its pinned content hash",
    (_label, version) => {
      expect(computeLegalDocumentHash(version)).toBe(version.contentHash)
    },
  )

  it.each(versions.map((version) => [`${version.kind}@${version.version}`, version] as const))(
    "%s has unique sections and known required acknowledgements",
    (_label, version) => {
      const ids = version.sections.map((section) => section.id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(version.requiredAcknowledgements.every((id) => ids.includes(id))).toBe(true)
      expect(version.requiredAcknowledgements.length).toBeGreaterThan(0)
    },
  )

  it.each(
    versions
      .filter((version) => version.kind === "ai_delegation_agreement")
      .map((version) => [`${version.kind}@${version.version}`, version] as const),
  )(
    "%s meets the proposed substantive word floor",
    (_label, version) => {
      expect(countSubstantiveWords(version)).toBeGreaterThanOrEqual(
        LEGAL_DOCUMENT_LIMITS.minimumSubstantiveWords,
      )
    },
  )

  it("publishes a version only with an approval reference and effective date", () => {
    for (const version of versions.filter((candidate) => candidate.status === "published")) {
      expect(version.approval).not.toBeNull()
      expect(version.effectiveAt).not.toBeNull()
    }
    for (const version of versions.filter((candidate) => candidate.status === "draft")) {
      expect(version.effectiveAt).toBeNull()
    }
  })

  it("requires re-consent at the first version and whenever the status track changes", () => {
    for (const kindVersions of Object.values(LEGAL_DOCUMENT_REGISTRY)) {
      kindVersions.forEach((version, index) => {
        const previous = kindVersions[index - 1]
        if (previous === undefined || previous.status !== version.status) {
          expect(version.reconsent).toBe("required")
        }
      })
    }
  })

  it("keeps version identifiers unique per kind", () => {
    for (const kindVersions of Object.values(LEGAL_DOCUMENT_REGISTRY)) {
      const ids = kindVersions.map((version) => version.version)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it.each([
    ["ai_delegation_agreement", "docs/product/ai-delegation-agreement-draft.md"],
    ["privacy_notice", "docs/product/base-privacy-notice-draft.md"],
  ] as const)("matches the %s review copy in docs/product", (kind, path) => {
    const current = LEGAL_DOCUMENT_REGISTRY[kind].at(-1)
    expect(current).toBeDefined()
    const reviewCopy = readFileSync(path, "utf8")
    expect(reviewCopy.replaceAll("\r\n", "\n")).toBe(renderLegalDocumentMarkdown(current!))
  })

  it("marks drafts as not approved in the rendered export", () => {
    const draft = versions.find((version) => version.status === "draft")
    expect(draft && renderLegalDocumentMarkdown(draft)).toContain("NOT APPROVED TERMS")
  })
})
