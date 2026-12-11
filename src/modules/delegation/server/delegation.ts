import "server-only"
import { getDb } from "@/db"
import { logDelegationChange, logDelegationChangeFailure } from "@/modules/delegation/server/delegation-events"
import { createDrizzleDelegationRepository } from "@/modules/delegation/server/delegation-repository"
import { createDelegationService, type DelegationService } from "@/modules/delegation/server/delegation-service"

let service: DelegationService | undefined

export function getDelegationService(): DelegationService {
  service ??= createDelegationService({
    repository: createDrizzleDelegationRepository(getDb()),
    onChange: logDelegationChange,
    onChangeFailure: logDelegationChangeFailure,
  })
  return service
}
