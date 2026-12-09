CREATE TYPE "public"."resume_assistance" AS ENUM('none', 'ai');--> statement-breakpoint
CREATE TYPE "public"."resume_generation_failure" AS ENUM('dispatch_failed', 'profile_changed', 'consent_required', 'assist_unavailable', 'verification_failed', 'render_failed', 'interrupted');--> statement-breakpoint
CREATE TYPE "public"."resume_generation_status" AS ENUM('queued', 'generating', 'rendering', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."resume_kind" AS ENUM('master');--> statement-breakpoint
CREATE TYPE "public"."resume_language" AS ENUM('en', 'fr');--> statement-breakpoint
CREATE TYPE "public"."resume_origin" AS ENUM('generated', 'edited');--> statement-breakpoint
CREATE TYPE "public"."resume_render_failure" AS ENUM('dispatch_failed', 'storage_unconfigured', 'storage_failed', 'render_failed', 'interrupted');--> statement-breakpoint
CREATE TYPE "public"."resume_render_status" AS ENUM('queued', 'rendering', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."resume_stage" AS ENUM('queued', 'composing', 'assisting', 'verifying', 'rendering', 'storing', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."resume_template_key" AS ENUM('classic', 'modern', 'compact');--> statement-breakpoint
CREATE TABLE "resume_approval" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "resume_approval_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"kind" "resume_kind" NOT NULL,
	"resume_version_id" uuid NOT NULL,
	"content_hash" text NOT NULL,
	"file_hash" text NOT NULL,
	"profile_version_id" uuid NOT NULL,
	"session_id" uuid,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resume_approval_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "resume_approval_version_unique" UNIQUE("resume_version_id"),
	CONSTRAINT "resume_approval_content_hash_check" CHECK ("resume_approval"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_approval_file_hash_check" CHECK ("resume_approval"."file_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "resume_generation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "resume_kind" NOT NULL,
	"status" "resume_generation_status" NOT NULL,
	"stage" "resume_stage" NOT NULL,
	"template_key" "resume_template_key" NOT NULL,
	"template_version" integer NOT NULL,
	"language" "resume_language" NOT NULL,
	"assistance" "resume_assistance" NOT NULL,
	"fingerprint" text NOT NULL,
	"profile_version_id" uuid NOT NULL,
	"holder_name" text,
	"resume_version_id" uuid,
	"run_id" text,
	"failure" "resume_generation_failure",
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resume_generation_fingerprint_check" CHECK ("resume_generation"."fingerprint" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_generation_outcome_check" CHECK ("resume_generation"."status" <> 'ready' or "resume_generation"."resume_version_id" is not null),
	CONSTRAINT "resume_generation_failure_check" CHECK (("resume_generation"."status" = 'failed') = ("resume_generation"."failure" is not null))
);
--> statement-breakpoint
CREATE TABLE "resume_render" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"resume_version_id" uuid NOT NULL,
	"render_fingerprint" text NOT NULL,
	"status" "resume_render_status" NOT NULL,
	"file_key" text,
	"file_hash" text,
	"byte_size" integer,
	"page_count" integer,
	"run_id" text,
	"failure" "resume_render_failure",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resume_render_version_unique" UNIQUE("resume_version_id"),
	CONSTRAINT "resume_render_fingerprint_check" CHECK ("resume_render"."render_fingerprint" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_render_ready_check" CHECK (("resume_render"."status" = 'ready') = ("resume_render"."file_key" is not null and "resume_render"."file_hash" is not null and "resume_render"."byte_size" is not null and "resume_render"."page_count" is not null)),
	CONSTRAINT "resume_render_file_hash_check" CHECK ("resume_render"."file_hash" is null or "resume_render"."file_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_render_failure_check" CHECK (("resume_render"."status" = 'failed') = ("resume_render"."failure" is not null))
);
--> statement-breakpoint
CREATE TABLE "resume_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "resume_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"kind" "resume_kind" NOT NULL,
	"version" integer NOT NULL,
	"parent_version_id" uuid,
	"origin" "resume_origin" NOT NULL,
	"assistance" "resume_assistance" NOT NULL,
	"template_key" "resume_template_key" NOT NULL,
	"template_version" integer NOT NULL,
	"language" "resume_language" NOT NULL,
	"profile_version_id" uuid NOT NULL,
	"profile_content_hash" text NOT NULL,
	"content" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"fingerprint" text,
	"rejected_proposals" integer DEFAULT 0 NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resume_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "resume_version_user_kind_version_unique" UNIQUE("user_id","kind","version"),
	CONSTRAINT "resume_version_version_check" CHECK ("resume_version"."version" >= 1),
	CONSTRAINT "resume_version_template_version_check" CHECK ("resume_version"."template_version" >= 1),
	CONSTRAINT "resume_version_rejected_check" CHECK ("resume_version"."rejected_proposals" >= 0),
	CONSTRAINT "resume_version_content_hash_check" CHECK ("resume_version"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_version_profile_hash_check" CHECK ("resume_version"."profile_content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_version_fingerprint_check" CHECK ("resume_version"."fingerprint" is null or "resume_version"."fingerprint" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "resume_version_content_check" CHECK (jsonb_typeof("resume_version"."content") = 'object'),
	CONSTRAINT "resume_version_origin_check" CHECK (("resume_version"."origin" = 'generated') = ("resume_version"."fingerprint" is not null) and ("resume_version"."origin" = 'edited') = ("resume_version"."parent_version_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "resume_approval" ADD CONSTRAINT "resume_approval_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_approval" ADD CONSTRAINT "resume_approval_resume_version_id_resume_version_id_fk" FOREIGN KEY ("resume_version_id") REFERENCES "public"."resume_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_approval" ADD CONSTRAINT "resume_approval_profile_version_id_professional_profile_version_id_fk" FOREIGN KEY ("profile_version_id") REFERENCES "public"."professional_profile_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_generation" ADD CONSTRAINT "resume_generation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_generation" ADD CONSTRAINT "resume_generation_profile_version_id_professional_profile_version_id_fk" FOREIGN KEY ("profile_version_id") REFERENCES "public"."professional_profile_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_generation" ADD CONSTRAINT "resume_generation_resume_version_id_resume_version_id_fk" FOREIGN KEY ("resume_version_id") REFERENCES "public"."resume_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_render" ADD CONSTRAINT "resume_render_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_render" ADD CONSTRAINT "resume_render_resume_version_id_resume_version_id_fk" FOREIGN KEY ("resume_version_id") REFERENCES "public"."resume_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_version" ADD CONSTRAINT "resume_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_version" ADD CONSTRAINT "resume_version_profile_version_id_professional_profile_version_id_fk" FOREIGN KEY ("profile_version_id") REFERENCES "public"."professional_profile_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_version" ADD CONSTRAINT "resume_version_parent_version_id_fk" FOREIGN KEY ("parent_version_id") REFERENCES "public"."resume_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "resume_approval_user_kind_sequence_idx" ON "resume_approval" USING btree ("user_id","kind","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "resume_generation_user_kind_active_unique" ON "resume_generation" USING btree ("user_id","kind") WHERE "resume_generation"."status" in ('queued', 'generating', 'rendering');--> statement-breakpoint
CREATE INDEX "resume_generation_user_created_idx" ON "resume_generation" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "resume_render_user_fingerprint_idx" ON "resume_render" USING btree ("user_id","render_fingerprint");--> statement-breakpoint
CREATE UNIQUE INDEX "resume_version_user_fingerprint_unique" ON "resume_version" USING btree ("user_id","fingerprint") WHERE "resume_version"."fingerprint" is not null;--> statement-breakpoint
CREATE INDEX "resume_version_user_kind_sequence_idx" ON "resume_version" USING btree ("user_id","kind","sequence");