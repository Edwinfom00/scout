import "server-only"
import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as authSchema from "@/db/auth-schema"
import * as consentSchema from "@/db/consent-schema"
import { getServerEnv } from "@/lib/server-env"

function createDatabase() {
  return drizzle(neon(getServerEnv().DATABASE_URL), { schema: { ...authSchema, ...consentSchema } })
}

export type Database = ReturnType<typeof createDatabase>

let db: Database | undefined

export function getDb(): Database {
  db ??= createDatabase()
  return db
}
