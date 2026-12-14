import type { NextRequest } from "next/server"
import { respondWithPolicyFile } from "@/modules/onboarding/server/policy-file"

export async function GET(_request: NextRequest, context: RouteContext<"/api/delegation/policies/[versionId]">) {
  const { versionId } = await context.params
  return respondWithPolicyFile(versionId)
}
