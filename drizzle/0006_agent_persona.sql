CREATE TYPE "public"."persona_creator" AS ENUM('user', 'system_default');--> statement-breakpoint
CREATE TABLE "agent_persona_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "agent_persona_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"display_name" text NOT NULL,
	"avatar_key" text NOT NULL,
	"accent_color_key" text NOT NULL,
	"personality_preset_key" text NOT NULL,
	"personality_preset_version" integer NOT NULL,
	"conversation_language" text NOT NULL,
	"introduction_template_key" text NOT NULL,
	"introduction_template_version" integer NOT NULL,
	"created_by" "persona_creator" NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_persona_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "agent_persona_version_user_version_unique" UNIQUE("user_id","version"),
	CONSTRAINT "agent_persona_version_version_check" CHECK ("agent_persona_version"."version" >= 1),
	CONSTRAINT "agent_persona_version_display_name_check" CHECK (char_length("agent_persona_version"."display_name") between 1 and 128),
	CONSTRAINT "agent_persona_version_catalog_versions_check" CHECK ("agent_persona_version"."personality_preset_version" >= 1 and "agent_persona_version"."introduction_template_version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "agent_persona_version" ADD CONSTRAINT "agent_persona_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_persona_version_user_sequence_idx" ON "agent_persona_version" USING btree ("user_id","sequence");