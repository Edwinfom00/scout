import "server-only"
import { getDb } from "@/db"
import {
  logGeographyChange,
  logGeographyChangeFailure,
  logPlaceDataFailure,
} from "@/modules/geography/server/geography-events"
import { createGeographyService, type GeographyService } from "@/modules/geography/server/geography-service"
import { getPlaceDirectory } from "@/modules/geography/server/place-data"
import { createDrizzleGeographicTargetRepository } from "@/modules/geography/server/target-repository"

let service: GeographyService | undefined

export function getGeographyService(): GeographyService {
  service ??= createGeographyService({
    repository: createDrizzleGeographicTargetRepository(getDb()),
    directory: getPlaceDirectory(),
    onChange: logGeographyChange,
    onChangeFailure: logGeographyChangeFailure,
    onPlaceDataFailure: (error) => logPlaceDataFailure("resolve", error),
  })
  return service
}
