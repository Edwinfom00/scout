CREATE TYPE "public"."profile_fact_verification" AS ENUM('user_confirmed');--> statement-breakpoint
CREATE TABLE "professional_profile_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "professional_profile_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"facts" jsonb NOT NULL,
	"verification" "profile_fact_verification" NOT NULL,
	"content_hash" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "professional_profile_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "professional_profile_version_user_version_unique" UNIQUE("user_id","version"),
	CONSTRAINT "professional_profile_version_version_check" CHECK ("professional_profile_version"."version" >= 1),
	CONSTRAINT "professional_profile_version_content_hash_check" CHECK ("professional_profile_version"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "professional_profile_version_facts_check" CHECK (jsonb_typeof("professional_profile_version"."facts") = 'object')
);
--> statement-breakpoint
ALTER TABLE "professional_profile_version" ADD CONSTRAINT "professional_profile_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "professional_profile_version_user_sequence_idx" ON "professional_profile_version" USING btree ("user_id","sequence");