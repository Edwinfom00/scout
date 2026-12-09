import "server-only"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type { ResumeError } from "@/modules/resume/@types"
import { RESUME_PDF_CONTENT_TYPE, RESUME_SVG_CONTENT_TYPE } from "@/modules/resume/constants/resume"
import { toResumeSubject } from "@/modules/resume/server/auth-contract"
import { getMasterResumePreview, getMasterResumeTemplatePreview } from "@/modules/resume/server/queries"

const PREVIEW_ERROR_STATUS: Partial<Record<ResumeError, number>> = {
  invalid_input: 400,
  unauthenticated: 401,
  not_found: 404,
  profile_not_confirmed: 409,
  hash_mismatch: 409,
}

function previewError(error: ResumeError) {
  return Response.json(
    { error },
    { status: PREVIEW_ERROR_STATUS[error] ?? 503, headers: { "Cache-Control": "no-store" } },
  )
}

export async function respondWithResumePreview(resumeVersionId: string): Promise<Response> {
  const session = await getCurrentSession()
  if (!session) return previewError("unauthenticated")
  const result = await getMasterResumePreview(session.user.id, { resumeVersionId })
  if (!result.ok) return previewError(result.error)
  const { bytes, fileHash, fileName } = result.value
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": RESUME_PDF_CONTENT_TYPE,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Resume-File-Hash": fileHash,
    },
  })
}

export async function respondWithTemplatePreview(templateKey: string, language: string | null): Promise<Response> {
  const session = await getCurrentSession()
  if (!session) return previewError("unauthenticated")
  const result = await getMasterResumeTemplatePreview(toResumeSubject(session), { templateKey, language })
  if (!result.ok) return previewError(result.error)
  return new Response(result.value.svg, {
    headers: {
      "Content-Type": RESUME_SVG_CONTENT_TYPE,
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
