import type { NextRequest } from "next/server"
import { respondWithTemplatePreview } from "@/modules/onboarding/server/resume-preview"

export async function GET(request: NextRequest, context: RouteContext<"/api/resume/templates/[templateKey]/preview">) {
  const { templateKey } = await context.params
  return respondWithTemplatePreview(templateKey, request.nextUrl.searchParams.get("language"))
}
