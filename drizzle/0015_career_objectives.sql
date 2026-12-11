CREATE TABLE "career_objectives_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "career_objectives_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"schema_version" integer NOT NULL,
	"objectives" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "career_objectives_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "career_objectives_version_user_version_unique" UNIQUE("user_id","version"),
	CONSTRAINT "career_objectives_version_version_check" CHECK ("career_objectives_version"."version" >= 1),
	CONSTRAINT "career_objectives_version_schema_version_check" CHECK ("career_objectives_version"."schema_version" >= 1),
	CONSTRAINT "career_objectives_version_content_hash_check" CHECK ("career_objectives_version"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "career_objectives_version_objectives_check" CHECK (jsonb_typeof("career_objectives_version"."objectives") = 'object')
);
--> statement-breakpoint
ALTER TABLE "career_objectives_version" ADD CONSTRAINT "career_objectives_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_objectives_version_user_sequence_idx" ON "career_objectives_version" USING btree ("user_id","sequence");