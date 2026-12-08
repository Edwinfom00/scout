import { sql } from "drizzle-orm"
import {
  bigint,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { PERSONA_CREATORS } from "../modules/agent-persona/constants/catalog"
import { user } from "./auth-schema"

export const personaCreator = pgEnum("persona_creator", PERSONA_CREATORS)

export const agentPersonaVersion = pgTable(
  "agent_persona_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigint("sequence", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    displayName: text("display_name").notNull(),
    avatarKey: text("avatar_key").notNull(),
    accentColorKey: text("accent_color_key").notNull(),
    personalityPresetKey: text("personality_preset_key").notNull(),
    personalityPresetVersion: integer("personality_preset_version").notNull(),
    conversationLanguage: text("conversation_language").notNull(),
    introductionTemplateKey: text("introduction_template_key").notNull(),
    introductionTemplateVersion: integer("introduction_template_version").notNull(),
    createdBy: personaCreator("created_by").notNull(),
    sessionId: uuid("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("agent_persona_version_sequence_unique").on(table.sequence),
    unique("agent_persona_version_user_version_unique").on(table.userId, table.version),
    index("agent_persona_version_user_sequence_idx").on(table.userId, table.sequence),
    check("agent_persona_version_version_check", sql`${table.version} >= 1`),
    check(
      "agent_persona_version_display_name_check",
      sql`char_length(${table.displayName}) between 1 and 128`,
    ),
    check(
      "agent_persona_version_catalog_versions_check",
      sql`${table.personalityPresetVersion} >= 1 and ${table.introductionTemplateVersion} >= 1`,
    ),
  ],
)
