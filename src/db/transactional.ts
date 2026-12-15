import "server-only"
import { Pool } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-serverless"
import * as discoverySchema from "@/db/discovery-schema"
import * as opportunityIndexSchema from "@/db/opportunity-index-schema"
import { getServerEnv } from "@/lib/server-env"

const POOL_MAX_CONNECTIONS = 4

function createTransactionalDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, max: POOL_MAX_CONNECTIONS })
  return drizzle({ client: pool, schema: { ...discoverySchema, ...opportunityIndexSchema } })
}

export type TransactionalDatabase = ReturnType<typeof createTransactionalDatabase>

let database: TransactionalDatabase | undefined

export function getTransactionalDb(): TransactionalDatabase {
  database ??= createTransactionalDatabase(getServerEnv().DATABASE_URL)
  return database
}

export function createTransactionalDbFor(connectionString: string): TransactionalDatabase {
  return createTransactionalDatabase(connectionString)
}
