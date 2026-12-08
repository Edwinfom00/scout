import "server-only"
import { getDb } from "@/db"
import { logProfileChange, logProfileChangeFailure } from "@/modules/professional-profile/server/profile-events"
import { createDrizzleProfileRepository } from "@/modules/professional-profile/server/profile-repository"
import { createProfileService, type ProfileService } from "@/modules/professional-profile/server/profile-service"

let service: ProfileService | undefined

export function getProfileService(): ProfileService {
  service ??= createProfileService({
    repository: createDrizzleProfileRepository(getDb()),
    onChange: logProfileChange,
    onChangeFailure: logProfileChangeFailure,
  })
  return service
}
