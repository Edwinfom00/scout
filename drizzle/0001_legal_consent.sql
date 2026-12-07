CREATE TYPE "public"."acceptance_capture_method" AS ENUM('web_review_form');--> statement-breakpoint
CREATE TYPE "public"."legal_document_kind" AS ENUM('ai_delegation_agreement');--> statement-breakpoint
CREATE TYPE "public"."legal_document_language" AS ENUM('en');--> statement-breakpoint
CREATE TYPE "public"."legal_document_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."revocation_actor" AS ENUM('user', 'operator');--> statement-breakpoint
CREATE TYPE "public"."revocation_reason" AS ENUM('user_withdrawn', 'operator_withdrawn');--> statement-breakpoint
CREATE TABLE "legal_acceptance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "legal_acceptance_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"document_kind" "legal_document_kind" NOT NULL,
	"document_version" text NOT NULL,
	"document_status" "legal_document_status" NOT NULL,
	"document_language" "legal_document_language" NOT NULL,
	"content_hash" text NOT NULL,
	"acknowledged_section_ids" text[] NOT NULL,
	"capture_method" "acceptance_capture_method" NOT NULL,
	"session_id" uuid,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "legal_acceptance_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "legal_acceptance_id_user_unique" UNIQUE("id","user_id"),
	CONSTRAINT "legal_acceptance_content_hash_check" CHECK ("legal_acceptance"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "legal_acceptance_document_version_check" CHECK (char_length("legal_acceptance"."document_version") between 1 and 32)
);
--> statement-breakpoint
CREATE TABLE "legal_acceptance_revocation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"acceptance_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"actor" "revocation_actor" NOT NULL,
	"reason" "revocation_reason" NOT NULL,
	"revoked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "legal_acceptance_revocation_acceptance_unique" UNIQUE("acceptance_id")
);
--> statement-breakpoint
ALTER TABLE "legal_acceptance" ADD CONSTRAINT "legal_acceptance_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_acceptance_revocation" ADD CONSTRAINT "legal_acceptance_revocation_acceptance_user_fk" FOREIGN KEY ("acceptance_id","user_id") REFERENCES "public"."legal_acceptance"("id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "legal_acceptance_user_kind_sequence_idx" ON "legal_acceptance" USING btree ("user_id","document_kind","sequence");--> statement-breakpoint
CREATE INDEX "legal_acceptance_revocation_user_idx" ON "legal_acceptance_revocation" USING btree ("user_id");