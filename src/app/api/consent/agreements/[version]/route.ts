import type { NextRequest } from "next/server"
import { respondWithAgreementFile } from "@/modules/onboarding/server/agreement-file"

export async function GET(_request: NextRequest, context: RouteContext<"/api/consent/agreements/[version]">) {
  const { version } = await context.params
  return respondWithAgreementFile(version)
}
