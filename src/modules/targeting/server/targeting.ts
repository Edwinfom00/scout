import "server-only";
import { getDb } from "@/db";
import { createDrizzleCurrencyDirectory, withCurrencyCache } from "@/modules/targeting/server/currency-directory"
import { createDrizzleCareerObjectivesRepository } from "@/modules/targeting/server/objectives-repository";
import {
  logCurrencyDataFailure,
  logTargetingChange,
  logTargetingChangeFailure,
} from "@/modules/targeting/server/targeting-events";
import {
  createTargetingService,
  type TargetingService,
} from "@/modules/targeting/server/targeting-service";

let service: TargetingService | undefined;

export function getTargetingService(): TargetingService {
  service ??= createTargetingService({
    repository: createDrizzleCareerObjectivesRepository(getDb()),
    currencies: withCurrencyCache(createDrizzleCurrencyDirectory(getDb())),
    onCurrencyDataFailure: logCurrencyDataFailure,
    onChange: logTargetingChange,
    onChangeFailure: logTargetingChangeFailure,
  });
  return service;
}
