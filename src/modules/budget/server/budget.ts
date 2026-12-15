import "server-only"
import { getTransactionalDb } from "@/db/transactional"
import { createBudgetService, type BudgetService } from "@/modules/budget/server/budget-service"
import { createDrizzleBudgetStore } from "@/modules/budget/server/drizzle-budget-store"

let service: BudgetService | undefined

export function getBudgetService(): BudgetService {
  service ??= createBudgetService({ store: createDrizzleBudgetStore(getTransactionalDb()) })
  return service
}
