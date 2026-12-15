import { sql } from "drizzle-orm"
import { check, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core"
import { user } from "./auth-schema"

export const autonomousUsage = pgTable(
  "autonomous_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    workKind: text("work_kind").notNull(),
    workId: text("work_id").notNull(),
    reservedSeconds: integer("reserved_seconds").notNull(),
    chargedSeconds: integer("charged_seconds").notNull().default(0),
    state: text("state").notNull().default("reserved"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
  },
  (table) => [
    unique("autonomous_usage_work_unique").on(table.workKind, table.workId),
    index("autonomous_usage_user_period_idx").on(table.userId, table.periodStart),
    check("autonomous_usage_state_check", sql`${table.state} in ('reserved', 'settled', 'released')`),
    check("autonomous_usage_seconds_check", sql`${table.reservedSeconds} >= 0 and ${table.chargedSeconds} >= 0 and ${table.chargedSeconds} <= ${table.reservedSeconds}`),
    check("autonomous_usage_kind_check", sql`${table.workKind} in ('opportunity_search')`),
  ],
)
