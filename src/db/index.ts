import "server-only"
import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as agentPersonaSchema from "@/db/agent-persona-schema"
import * as authSchema from "@/db/auth-schema"
import * as budgetSchema from "@/db/budget-schema"
import * as connectionsSchema from "@/db/connections-schema"
import * as consentSchema from "@/db/consent-schema"
import * as delegationSchema from "@/db/delegation-schema"
import * as discoverySchema from "@/db/discovery-schema"
import * as geographySchema from "@/db/geography-schema"
import * as identitySchema from "@/db/identity-schema"
import * as matchingSchema from "@/db/matching-schema"
import * as opportunityIndexSchema from "@/db/opportunity-index-schema"
import * as professionalProfileSchema from "@/db/professional-profile-schema"
import * as resumeSchema from "@/db/resume-schema"
import * as targetingSchema from "@/db/targeting-schema"
import * as templatesSchema from "@/db/templates-schema"
import { getServerEnv } from "@/lib/server-env"

function createDatabaseFor(connectionString: string) {
  return drizzle(neon(connectionString), {
    schema: { ...authSchema, ...consentSchema, ...agentPersonaSchema, ...professionalProfileSchema, ...resumeSchema, ...geographySchema, ...targetingSchema, ...connectionsSchema, ...templatesSchema, ...delegationSchema, ...identitySchema, ...discoverySchema, ...opportunityIndexSchema, ...matchingSchema, ...budgetSchema },
  })
}

export { createDatabaseFor }

export type Database = ReturnType<typeof createDatabaseFor>

let db: Database | undefined

export function getDb(): Database {
  db ??= createDatabaseFor(getServerEnv().DATABASE_URL)
  return db
}
