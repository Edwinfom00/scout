import "server-only"
import { exportLegalDocument, getLegalDocumentForReview, getMyAcceptanceHistory } from "@/modules/consent/server/queries"
import { getCurrentSession } from "@/modules/identity/server/queries"
import { AGREEMENT_DOCUMENT_KIND } from "@/modules/onboarding/constants/journey"

type AgreementFileError = "invalid_input" | "unauthenticated" | "agreement_not_found" | "store_unavailable"

const AGREEMENT_FILE_STATUS: Record<AgreementFileError, number> = {
  invalid_input: 400,
  unauthenticated: 401,
  agreement_not_found: 404,
  store_unavailable: 503,
}

const VERSION_PATTERN = /^[0-9A-Za-z.-]{1,32}$/

function agreementFileError(error: AgreementFileError) {
  return Response.json({ error }, { status: AGREEMENT_FILE_STATUS[error], headers: { "Cache-Control": "no-store" } })
}

async function isVersionOpenToUser(version: string): Promise<boolean | null> {
  if (getLegalDocumentForReview(AGREEMENT_DOCUMENT_KIND)?.version === version) return true
  const history = await getMyAcceptanceHistory()
  if (!history.ok) return null
  return history.value.some(
    (record) => record.documentKind === AGREEMENT_DOCUMENT_KIND && record.documentVersion === version,
  )
}

export async function respondWithAgreementFile(version: string): Promise<Response> {
  const session = await getCurrentSession()
  if (!session) return agreementFileError("unauthenticated")
  if (!VERSION_PATTERN.test(version)) return agreementFileError("invalid_input")

  const open = await isVersionOpenToUser(version)
  if (open === null) return agreementFileError("store_unavailable")
  if (!open) return agreementFileError("agreement_not_found")

  const file = exportLegalDocument(AGREEMENT_DOCUMENT_KIND, version)
  if (file === null) return agreementFileError("agreement_not_found")

  const body = new TextEncoder().encode(file.markdown)
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `attachment; filename="${file.fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
