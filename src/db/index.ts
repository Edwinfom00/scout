import "server-only"
import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import { serverEnv } from "@/lib/server-env"

const sql = neon(serverEnv.DATABASE_URL)

export const db = drizzle(sql)

export type Database = typeof db
