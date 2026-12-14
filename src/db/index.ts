import "server-only"
import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as agentPersonaSchema from "@/db/agent-persona-schema"
import * as authSchema from "@/db/auth-schema"
import * as connectionsSchema from "@/db/connections-schema"
import * as consentSchema from "@/db/consent-schema"
import * as delegationSchema from "@/db/delegation-schema"
import * as geographySchema from "@/db/geography-schema"
import * as identitySchema from "@/db/identity-schema"
import * as professionalProfileSchema from "@/db/professional-profile-schema"
import * as resumeSchema from "@/db/resume-schema"
import * as targetingSchema from "@/db/targeting-schema"
import * as templatesSchema from "@/db/templates-schema"
import { getServerEnv } from "@/lib/server-env"

function createDatabase() {
  return drizzle(neon(getServerEnv().DATABASE_URL), {
    schema: { ...authSchema, ...consentSchema, ...agentPersonaSchema, ...professionalProfileSchema, ...resumeSchema, ...geographySchema, ...targetingSchema, ...connectionsSchema, ...templatesSchema, ...delegationSchema, ...identitySchema },
  })
}

export type Database = ReturnType<typeof createDatabase>

let db: Database | undefined

export function getDb(): Database {
  db ??= createDatabase()
  return db
}
