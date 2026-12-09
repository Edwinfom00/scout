import type { NextRequest } from "next/server"
import { respondWithResumePreview } from "@/modules/onboarding/server/resume-preview"

export async function GET(_request: NextRequest, context: RouteContext<"/api/resume/versions/[versionId]/preview">) {
  const { versionId } = await context.params
  return respondWithResumePreview(versionId)
}
