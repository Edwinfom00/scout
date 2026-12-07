import "dotenv/config"
import { defineConfig } from "drizzle-kit"
import { parseServerEnv } from "./src/lib/env"

export default defineConfig({
  schema: "./src/db/*-schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: parseServerEnv().DATABASE_URL,
  },
  strict: true,
  verbose: true,
})
