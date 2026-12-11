import "server-only"
import type { TemplatesResult, TemplatesSubject, TemplateVersionRecord } from "@/modules/templates/@types"
import { getTemplatesService } from "@/modules/templates/server/templates"

export function confirmTemplateForSubject(
  subject: TemplatesSubject,
  input: unknown,
): Promise<TemplatesResult<TemplateVersionRecord>> {
  return getTemplatesService().confirm(subject, input)
}
