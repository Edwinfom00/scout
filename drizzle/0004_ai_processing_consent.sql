CREATE TYPE "public"."ai_processing_decision" AS ENUM('granted', 'declined');--> statement-breakpoint
CREATE TABLE "ai_processing_consent_decision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "ai_processing_consent_decision_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"notice_version" text NOT NULL,
	"notice_status" "legal_document_status" NOT NULL,
	"notice_language" "legal_document_language" NOT NULL,
	"notice_content_hash" text NOT NULL,
	"providers_disclosed" jsonb NOT NULL,
	"purposes" text[] NOT NULL,
	"decision" "ai_processing_decision" NOT NULL,
	"capture_method" "acceptance_capture_method" NOT NULL,
	"session_id" uuid,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_processing_consent_decision_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "ai_processing_consent_decision_content_hash_check" CHECK ("ai_processing_consent_decision"."notice_content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ai_processing_consent_decision_notice_version_check" CHECK (char_length("ai_processing_consent_decision"."notice_version") between 1 and 32),
	CONSTRAINT "ai_processing_consent_decision_providers_check" CHECK (jsonb_typeof("ai_processing_consent_decision"."providers_disclosed") = 'array' and jsonb_array_length("ai_processing_consent_decision"."providers_disclosed") > 0)
);
--> statement-breakpoint
ALTER TABLE "ai_processing_consent_decision" ADD CONSTRAINT "ai_processing_consent_decision_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_processing_consent_decision_user_sequence_idx" ON "ai_processing_consent_decision" USING btree ("user_id","sequence");