import "server-only"
import { getDb } from "@/db"
import { logTemplatesChange, logTemplatesChangeFailure } from "@/modules/templates/server/template-events"
import { createDrizzleTemplateRepository } from "@/modules/templates/server/template-repository"
import { createTemplatesService, type TemplatesService } from "@/modules/templates/server/templates-service"

let service: TemplatesService | undefined

export function getTemplatesService(): TemplatesService {
  service ??= createTemplatesService({
    repository: createDrizzleTemplateRepository(getDb()),
    onChange: logTemplatesChange,
    onChangeFailure: logTemplatesChangeFailure,
  })
  return service
}
