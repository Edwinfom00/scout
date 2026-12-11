CREATE TABLE "action_class_decision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "action_class_decision_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"action_class" text NOT NULL,
	"connection" text NOT NULL,
	"decision" text NOT NULL,
	"daily_limit" integer,
	"disclosure_version" text NOT NULL,
	"disclosure_hash" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "action_class_decision_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "action_class_decision_action_class_check" CHECK ("action_class_decision"."action_class" in ('email.send')),
	CONSTRAINT "action_class_decision_connection_check" CHECK ("action_class_decision"."connection" in ('gmail', 'outlook')),
	CONSTRAINT "action_class_decision_decision_check" CHECK ("action_class_decision"."decision" in ('granted', 'withheld')),
	CONSTRAINT "action_class_decision_daily_limit_check" CHECK (("action_class_decision"."decision" = 'granted' and "action_class_decision"."daily_limit" in (1, 3, 5, 10)) or ("action_class_decision"."decision" = 'withheld' and "action_class_decision"."daily_limit" is null)),
	CONSTRAINT "action_class_decision_disclosure_hash_check" CHECK ("action_class_decision"."disclosure_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "delegation_mode_selection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "delegation_mode_selection_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"mode" text NOT NULL,
	"catalog_version" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delegation_mode_selection_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "delegation_mode_selection_mode_check" CHECK ("delegation_mode_selection"."mode" in ('discovery', 'copilot', 'autopilot'))
);
--> statement-breakpoint
CREATE TABLE "communication_template_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "communication_template_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"template_key" text NOT NULL,
	"purpose" text NOT NULL,
	"version" integer NOT NULL,
	"catalog_version" text NOT NULL,
	"language" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"allowed_modes" text[] NOT NULL,
	"content_hash" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "communication_template_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "communication_template_version_user_key_version_unique" UNIQUE("user_id","template_key","version"),
	CONSTRAINT "communication_template_version_key_check" CHECK ("communication_template_version"."template_key" in ('recruiter_outreach', 'application_cover_note', 'follow_up', 'interview_thank_you')),
	CONSTRAINT "communication_template_version_purpose_check" CHECK ("communication_template_version"."purpose" in ('outreach', 'application', 'follow_up', 'thank_you')),
	CONSTRAINT "communication_template_version_version_check" CHECK ("communication_template_version"."version" >= 1),
	CONSTRAINT "communication_template_version_language_check" CHECK ("communication_template_version"."language" in ('en', 'fr')),
	CONSTRAINT "communication_template_version_subject_check" CHECK (char_length("communication_template_version"."subject") between 1 and 160),
	CONSTRAINT "communication_template_version_body_check" CHECK (char_length("communication_template_version"."body") between 20 and 3000),
	CONSTRAINT "communication_template_version_modes_check" CHECK ("communication_template_version"."allowed_modes" <@ array['copilot', 'autopilot']::text[]),
	CONSTRAINT "communication_template_version_content_hash_check" CHECK ("communication_template_version"."content_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "action_class_decision" ADD CONSTRAINT "action_class_decision_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delegation_mode_selection" ADD CONSTRAINT "delegation_mode_selection_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communication_template_version" ADD CONSTRAINT "communication_template_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "action_class_decision_user_sequence_idx" ON "action_class_decision" USING btree ("user_id","sequence");--> statement-breakpoint
CREATE INDEX "delegation_mode_selection_user_sequence_idx" ON "delegation_mode_selection" USING btree ("user_id","sequence");--> statement-breakpoint
CREATE INDEX "communication_template_version_user_sequence_idx" ON "communication_template_version" USING btree ("user_id","sequence");