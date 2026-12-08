CREATE TYPE "public"."profile_cv_import_failure" AS ENUM('unreadable_pdf', 'no_text_layer', 'too_many_pages', 'extraction_failed', 'nothing_found', 'interrupted');--> statement-breakpoint
CREATE TYPE "public"."profile_cv_import_status" AS ENUM('reading', 'extracting', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "profile_cv_import" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "profile_cv_import_status" NOT NULL,
	"file_name" text NOT NULL,
	"page_count" integer,
	"sections" jsonb NOT NULL,
	"proposal" jsonb,
	"failure" "profile_cv_import_failure",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_cv_import_user_unique" UNIQUE("user_id"),
	CONSTRAINT "profile_cv_import_sections_check" CHECK (jsonb_typeof("profile_cv_import"."sections") = 'object'),
	CONSTRAINT "profile_cv_import_outcome_check" CHECK (("profile_cv_import"."status" = 'ready') = ("profile_cv_import"."proposal" is not null) and ("profile_cv_import"."status" = 'failed') = ("profile_cv_import"."failure" is not null))
);
--> statement-breakpoint
ALTER TABLE "profile_cv_import" ADD CONSTRAINT "profile_cv_import_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;