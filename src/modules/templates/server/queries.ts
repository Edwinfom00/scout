import "server-only"
import type { TemplatesResult, TemplatesStatus } from "@/modules/templates/@types"
import { getTemplatesService } from "@/modules/templates/server/templates"

export function getTemplatesStatus(userId: string): Promise<TemplatesResult<TemplatesStatus>> {
  return getTemplatesService().getStatus(userId)
}
