import "server-only"
import { createHash } from "node:crypto"
import type { TemplateContent } from "@/modules/templates/@types"
import { TEMPLATE_CATALOG_VERSION, TEMPLATE_PURPOSES } from "@/modules/templates/constants/templates"
import { orderedModes, type TemplateInput } from "@/modules/templates/validators/template"

export function toTemplateContent(input: TemplateInput): TemplateContent {
  return {
    templateKey: input.templateKey,
    purpose: TEMPLATE_PURPOSES[input.templateKey],
    language: input.language,
    subject: input.subject,
    body: input.body,
    allowedModes: orderedModes(input.allowedModes),
  }
}

export function computeTemplateHash(content: TemplateContent): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        TEMPLATE_CATALOG_VERSION,
        content.templateKey,
        content.purpose,
        content.language,
        content.subject,
        content.body,
        content.allowedModes,
      ]),
      "utf8",
    )
    .digest("hex")
}
