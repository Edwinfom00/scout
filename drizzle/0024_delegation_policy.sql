CREATE TABLE "delegation_policy_approval" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "delegation_policy_approval_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"policy_version_id" uuid NOT NULL,
	"policy_version" integer NOT NULL,
	"content_hash" text NOT NULL,
	"acknowledged_sections" jsonb NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delegation_policy_approval_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "delegation_policy_approval_content_hash_check" CHECK ("delegation_policy_approval"."content_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "delegation_policy_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "delegation_policy_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"schema_version" text NOT NULL,
	"generator_version" text NOT NULL,
	"language" text NOT NULL,
	"structure" jsonb NOT NULL,
	"document" jsonb NOT NULL,
	"structure_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"page_count" integer NOT NULL,
	"word_count" integer NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delegation_policy_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "delegation_policy_version_user_version_unique" UNIQUE("user_id","version"),
	CONSTRAINT "delegation_policy_version_version_check" CHECK ("delegation_policy_version"."version" >= 1),
	CONSTRAINT "delegation_policy_version_page_count_check" CHECK ("delegation_policy_version"."page_count" >= 10),
	CONSTRAINT "delegation_policy_version_structure_hash_check" CHECK ("delegation_policy_version"."structure_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "delegation_policy_version_content_hash_check" CHECK ("delegation_policy_version"."content_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "delegation_policy_approval" ADD CONSTRAINT "delegation_policy_approval_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delegation_policy_approval" ADD CONSTRAINT "delegation_policy_approval_policy_version_id_delegation_policy_version_id_fk" FOREIGN KEY ("policy_version_id") REFERENCES "public"."delegation_policy_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delegation_policy_version" ADD CONSTRAINT "delegation_policy_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "delegation_policy_approval_user_sequence_idx" ON "delegation_policy_approval" USING btree ("user_id","sequence");--> statement-breakpoint
CREATE INDEX "delegation_policy_version_user_sequence_idx" ON "delegation_policy_version" USING btree ("user_id","sequence");