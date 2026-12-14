import "server-only"
import type { PolicyError } from "@/modules/delegation/@types"
import { getPolicyFile } from "@/modules/delegation/server/queries"
import { getCurrentSession } from "@/modules/identity/server/queries"

const POLICY_FILE_STATUS: Partial<Record<PolicyError, number>> = {
  invalid_input: 400,
  unauthenticated: 401,
  policy_not_found: 404,
}

function policyFileError(error: PolicyError) {
  return Response.json({ error }, { status: POLICY_FILE_STATUS[error] ?? 503, headers: { "Cache-Control": "no-store" } })
}

export async function respondWithPolicyFile(versionId: string): Promise<Response> {
  const session = await getCurrentSession()
  if (!session) return policyFileError("unauthenticated")
  const result = await getPolicyFile(session.user.id, versionId)
  if (!result.ok) return policyFileError(result.error)
  const { bytes, fileName } = result.value
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
