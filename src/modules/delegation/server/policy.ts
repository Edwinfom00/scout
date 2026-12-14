import "server-only"
import { getDb } from "@/db"
import { getDelegationService } from "@/modules/delegation/server/delegation"
import { logPolicyChange, logPolicyChangeFailure } from "@/modules/delegation/server/policy-events"
import { createDrizzlePolicyRepository } from "@/modules/delegation/server/policy-repository"
import { createPolicyService, type PolicyService } from "@/modules/delegation/server/policy-service"

let service: PolicyService | undefined

export function getPolicyService(): PolicyService {
  service ??= createPolicyService({
    repository: createDrizzlePolicyRepository(getDb()),
    loadDelegationStatus: (userId, eligible) => getDelegationService().getStatus(userId, eligible),
    onChange: logPolicyChange,
    onChangeFailure: logPolicyChangeFailure,
  })
  return service
}
