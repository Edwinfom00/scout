CREATE TABLE "autonomous_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"work_kind" text NOT NULL,
	"work_id" text NOT NULL,
	"reserved_seconds" integer NOT NULL,
	"charged_seconds" integer DEFAULT 0 NOT NULL,
	"state" text DEFAULT 'reserved' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "autonomous_usage_work_unique" UNIQUE("work_kind","work_id"),
	CONSTRAINT "autonomous_usage_state_check" CHECK ("autonomous_usage"."state" in ('reserved', 'settled', 'released')),
	CONSTRAINT "autonomous_usage_seconds_check" CHECK ("autonomous_usage"."reserved_seconds" >= 0 and "autonomous_usage"."charged_seconds" >= 0 and "autonomous_usage"."charged_seconds" <= "autonomous_usage"."reserved_seconds"),
	CONSTRAINT "autonomous_usage_kind_check" CHECK ("autonomous_usage"."work_kind" in ('opportunity_search'))
);
--> statement-breakpoint
CREATE TABLE "discovery_source" (
	"id" text PRIMARY KEY NOT NULL,
	"adapter_key" text NOT NULL,
	"adapter_version" text NOT NULL,
	"board_token" text NOT NULL,
	"instance" text DEFAULT 'global' NOT NULL,
	"organization_name" text NOT NULL,
	"organization_website" text,
	"catalog_version" text NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"review" text DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"policy_version" text NOT NULL,
	"health" text DEFAULT 'healthy' NOT NULL,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"circuit_open_until" timestamp with time zone,
	"last_attempt_at" timestamp with time zone,
	"last_success_at" timestamp with time zone,
	"last_listing_count" integer,
	"last_outcome" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discovery_source_id_check" CHECK ("discovery_source"."id" ~ '^(ats|search):[a-z]+:[A-Za-z0-9._-]{1,120}$'),
	CONSTRAINT "discovery_source_adapter_check" CHECK ("discovery_source"."adapter_key" in ('greenhouse', 'lever', 'ashby')),
	CONSTRAINT "discovery_source_instance_check" CHECK ("discovery_source"."instance" in ('global', 'eu')),
	CONSTRAINT "discovery_source_review_check" CHECK ("discovery_source"."review" in ('pending', 'approved', 'rejected', 'expired')),
	CONSTRAINT "discovery_source_health_check" CHECK ("discovery_source"."health" in ('healthy', 'degraded', 'paused', 'circuit_open')),
	CONSTRAINT "discovery_source_priority_check" CHECK ("discovery_source"."priority" between 0 and 1000),
	CONSTRAINT "discovery_source_failures_check" CHECK ("discovery_source"."consecutive_failures" >= 0)
);
--> statement-breakpoint
CREATE TABLE "discovery_sync_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "discovery_sync_run_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"source_id" text NOT NULL,
	"work_key" text NOT NULL,
	"trigger" text NOT NULL,
	"state" text DEFAULT 'queued' NOT NULL,
	"correlation_id" text NOT NULL,
	"trigger_run_id" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"adapter_version" text NOT NULL,
	"policy_version" text NOT NULL,
	"outcome" text,
	"counters" jsonb,
	"duration_ms" integer,
	"lease_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	CONSTRAINT "discovery_sync_run_work_key_unique" UNIQUE("work_key"),
	CONSTRAINT "discovery_sync_run_trigger_check" CHECK ("discovery_sync_run"."trigger" in ('scheduled', 'requested', 'operator')),
	CONSTRAINT "discovery_sync_run_state_check" CHECK ("discovery_sync_run"."state" in ('queued', 'running', 'completed', 'partial', 'failed', 'skipped', 'cancelled')),
	CONSTRAINT "discovery_sync_run_attempts_check" CHECK ("discovery_sync_run"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "opportunity_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "opportunity_feedback_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"opportunity_version" integer NOT NULL,
	"organization_key" text NOT NULL,
	"country_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"evaluation_version" text,
	"score" integer,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retracted_at" timestamp with time zone,
	CONSTRAINT "opportunity_feedback_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "opportunity_feedback_kind_check" CHECK ("opportunity_feedback"."kind" in ('interested', 'not_interested', 'saved', 'dismissed', 'already_applied', 'not_relevant', 'incorrect_match', 'wrong_location', 'salary_mismatch'))
);
--> statement-breakpoint
CREATE TABLE "opportunity_match" (
	"user_id" uuid NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"opportunity_version" integer NOT NULL,
	"input_fingerprint" text NOT NULL,
	"evaluation_version" text NOT NULL,
	"outcome" text NOT NULL,
	"score" integer NOT NULL,
	"confidence" real NOT NULL,
	"evaluation" jsonb NOT NULL,
	"title" text NOT NULL,
	"organization" text NOT NULL,
	"organization_key" text NOT NULL,
	"workplace_mode" text NOT NULL,
	"country_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"published_at" timestamp with time zone,
	"run_id" uuid,
	"first_matched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"evaluated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "opportunity_match_pk" PRIMARY KEY("user_id","opportunity_id"),
	CONSTRAINT "opportunity_match_outcome_check" CHECK ("opportunity_match"."outcome" in ('eligible', 'review', 'excluded')),
	CONSTRAINT "opportunity_match_score_check" CHECK ("opportunity_match"."score" between 0 and 100),
	CONSTRAINT "opportunity_match_confidence_check" CHECK ("opportunity_match"."confidence" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "opportunity_match_analysis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"cache_key" text NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"prompt_version" text NOT NULL,
	"model_key" text NOT NULL,
	"analysis" jsonb,
	"input_tokens" integer,
	"output_tokens" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "opportunity_match_analysis_cache_unique" UNIQUE("user_id","cache_key"),
	CONSTRAINT "opportunity_match_analysis_cache_key_check" CHECK ("opportunity_match_analysis"."cache_key" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "opportunity_search_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "opportunity_search_run_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"trigger" text NOT NULL,
	"state" text DEFAULT 'queued' NOT NULL,
	"work_key" text NOT NULL,
	"correlation_id" text NOT NULL,
	"trigger_run_id" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"terms" text[] DEFAULT '{}'::text[] NOT NULL,
	"input_fingerprint" text,
	"plan" jsonb,
	"cursor" bigint DEFAULT 0 NOT NULL,
	"counters" jsonb NOT NULL,
	"failure" text,
	"active_ms" integer DEFAULT 0 NOT NULL,
	"charged_seconds" integer DEFAULT 0 NOT NULL,
	"parent_run_id" uuid,
	"lease_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	CONSTRAINT "opportunity_search_run_work_key_unique" UNIQUE("work_key"),
	CONSTRAINT "opportunity_search_run_trigger_check" CHECK ("opportunity_search_run"."trigger" in ('manual', 'scheduled', 'follow_up', 'resumed')),
	CONSTRAINT "opportunity_search_run_state_check" CHECK ("opportunity_search_run"."state" in ('queued', 'running', 'completed', 'partial', 'failed', 'cancelled', 'budget_paused')),
	CONSTRAINT "opportunity_search_run_cursor_check" CHECK ("opportunity_search_run"."cursor" >= 0),
	CONSTRAINT "opportunity_search_run_usage_check" CHECK ("opportunity_search_run"."active_ms" >= 0 and "opportunity_search_run"."charged_seconds" >= 0)
);
--> statement-breakpoint
CREATE TABLE "opportunity_user_state" (
	"user_id" uuid NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"state" text DEFAULT 'new' NOT NULL,
	"interested" boolean DEFAULT false NOT NULL,
	"dismissed_version" integer,
	"presented_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "opportunity_user_state_pk" PRIMARY KEY("user_id","opportunity_id"),
	CONSTRAINT "opportunity_user_state_state_check" CHECK ("opportunity_user_state"."state" in ('new', 'saved', 'dismissed', 'applied'))
);
--> statement-breakpoint
CREATE TABLE "opportunity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "opportunity_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"title" text NOT NULL,
	"normalized_title" text NOT NULL,
	"title_key" text NOT NULL,
	"organization" text NOT NULL,
	"organization_key" text NOT NULL,
	"organization_website" text,
	"department" text,
	"description_text" text,
	"responsibilities" text[] DEFAULT '{}'::text[] NOT NULL,
	"requirements" text[] DEFAULT '{}'::text[] NOT NULL,
	"required_skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"preferred_skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"employment_type" text,
	"seniority" text,
	"minimum_years_experience" integer,
	"workplace_mode" text DEFAULT 'unspecified' NOT NULL,
	"places" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"country_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"remote_eligible_countries" text[] DEFAULT '{}'::text[] NOT NULL,
	"salary_minimum" numeric(14, 2),
	"salary_maximum" numeric(14, 2),
	"salary_currency" text,
	"salary_period" text,
	"languages" text[] DEFAULT '{}'::text[] NOT NULL,
	"education" text,
	"sponsorship" text DEFAULT 'unknown' NOT NULL,
	"published_at" timestamp with time zone,
	"source_updated_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"canonical_url" text NOT NULL,
	"application_url" text NOT NULL,
	"content_hash" text NOT NULL,
	"description_fingerprint" text,
	"identity_key" text NOT NULL,
	"field_evidence" jsonb NOT NULL,
	"confidence" real NOT NULL,
	"verification" text DEFAULT 'verified' NOT NULL,
	"fact_source_record_id" uuid NOT NULL,
	"normalization_version" text NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"search_vector" "tsvector" GENERATED ALWAYS AS (setweight(to_tsvector('simple', coalesce("opportunity"."title", '')), 'A') || setweight(to_tsvector('simple', coalesce("opportunity"."organization", '')), 'B') || setweight(to_tsvector('simple', left(coalesce("opportunity"."description_text", ''), 20000)), 'C')) STORED,
	CONSTRAINT "opportunity_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "opportunity_status_check" CHECK ("opportunity"."status" in ('open', 'closed')),
	CONSTRAINT "opportunity_version_check" CHECK ("opportunity"."version" >= 1),
	CONSTRAINT "opportunity_workplace_check" CHECK ("opportunity"."workplace_mode" in ('onsite', 'hybrid', 'remote', 'unspecified')),
	CONSTRAINT "opportunity_sponsorship_check" CHECK ("opportunity"."sponsorship" in ('offered', 'not_offered', 'unknown')),
	CONSTRAINT "opportunity_verification_check" CHECK ("opportunity"."verification" in ('verified', 'partial', 'unverified')),
	CONSTRAINT "opportunity_content_hash_check" CHECK ("opportunity"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "opportunity_identity_key_check" CHECK ("opportunity"."identity_key" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "opportunity_salary_currency_check" CHECK ("opportunity"."salary_currency" is null or "opportunity"."salary_currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "opportunity_confidence_check" CHECK ("opportunity"."confidence" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "opportunity_source_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" text NOT NULL,
	"listing_key" text NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"source_url" text NOT NULL,
	"application_url" text NOT NULL,
	"content_hash" text NOT NULL,
	"normalized" jsonb NOT NULL,
	"raw" jsonb NOT NULL,
	"link_rule" text NOT NULL,
	"rules_version" text NOT NULL,
	"normalization_version" text NOT NULL,
	"last_sync_run_id" uuid,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "opportunity_source_record_listing_unique" UNIQUE("source_id","listing_key"),
	CONSTRAINT "opportunity_source_record_status_check" CHECK ("opportunity_source_record"."status" in ('open', 'closed')),
	CONSTRAINT "opportunity_source_record_link_rule_check" CHECK ("opportunity_source_record"."link_rule" in ('source_listing', 'canonical_url', 'cross_source_identity', 'content_fingerprint', 'new_opportunity')),
	CONSTRAINT "opportunity_source_record_content_hash_check" CHECK ("opportunity_source_record"."content_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "autonomous_usage" ADD CONSTRAINT "autonomous_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discovery_sync_run" ADD CONSTRAINT "discovery_sync_run_source_id_discovery_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."discovery_source"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_feedback" ADD CONSTRAINT "opportunity_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_feedback" ADD CONSTRAINT "opportunity_feedback_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_match" ADD CONSTRAINT "opportunity_match_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_match" ADD CONSTRAINT "opportunity_match_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_match_analysis" ADD CONSTRAINT "opportunity_match_analysis_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_match_analysis" ADD CONSTRAINT "opportunity_match_analysis_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_search_run" ADD CONSTRAINT "opportunity_search_run_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_user_state" ADD CONSTRAINT "opportunity_user_state_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_user_state" ADD CONSTRAINT "opportunity_user_state_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_source_record" ADD CONSTRAINT "opportunity_source_record_source_id_discovery_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."discovery_source"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_source_record" ADD CONSTRAINT "opportunity_source_record_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "autonomous_usage_user_period_idx" ON "autonomous_usage" USING btree ("user_id","period_start");--> statement-breakpoint
CREATE INDEX "discovery_source_schedule_idx" ON "discovery_source" USING btree ("enabled","priority","last_success_at");--> statement-breakpoint
CREATE INDEX "discovery_sync_run_source_idx" ON "discovery_sync_run" USING btree ("source_id","sequence");--> statement-breakpoint
CREATE INDEX "discovery_sync_run_state_idx" ON "discovery_sync_run" USING btree ("state","lease_expires_at");--> statement-breakpoint
CREATE INDEX "opportunity_feedback_user_idx" ON "opportunity_feedback" USING btree ("user_id","sequence");--> statement-breakpoint
CREATE INDEX "opportunity_feedback_opportunity_idx" ON "opportunity_feedback" USING btree ("user_id","opportunity_id");--> statement-breakpoint
CREATE INDEX "opportunity_match_user_score_idx" ON "opportunity_match" USING btree ("user_id","outcome","score");--> statement-breakpoint
CREATE INDEX "opportunity_match_user_recent_idx" ON "opportunity_match" USING btree ("user_id","first_matched_at");--> statement-breakpoint
CREATE INDEX "opportunity_search_run_user_idx" ON "opportunity_search_run" USING btree ("user_id","sequence");--> statement-breakpoint
CREATE INDEX "opportunity_search_run_state_idx" ON "opportunity_search_run" USING btree ("state","lease_expires_at");--> statement-breakpoint
CREATE INDEX "opportunity_user_state_user_idx" ON "opportunity_user_state" USING btree ("user_id","state");--> statement-breakpoint
CREATE INDEX "opportunity_status_sequence_idx" ON "opportunity" USING btree ("status","sequence");--> statement-breakpoint
CREATE INDEX "opportunity_organization_idx" ON "opportunity" USING btree ("organization_key","identity_key");--> statement-breakpoint
CREATE INDEX "opportunity_fingerprint_idx" ON "opportunity" USING btree ("organization_key","description_fingerprint");--> statement-breakpoint
CREATE INDEX "opportunity_canonical_url_idx" ON "opportunity" USING btree ("canonical_url");--> statement-breakpoint
CREATE INDEX "opportunity_application_url_idx" ON "opportunity" USING btree ("application_url");--> statement-breakpoint
CREATE INDEX "opportunity_title_idx" ON "opportunity" USING btree ("normalized_title");--> statement-breakpoint
CREATE INDEX "opportunity_published_idx" ON "opportunity" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "opportunity_observed_idx" ON "opportunity" USING btree ("last_observed_at");--> statement-breakpoint
CREATE INDEX "opportunity_country_codes_idx" ON "opportunity" USING gin ("country_codes");--> statement-breakpoint
CREATE INDEX "opportunity_search_idx" ON "opportunity" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "opportunity_source_record_opportunity_idx" ON "opportunity_source_record" USING btree ("opportunity_id");--> statement-breakpoint
CREATE INDEX "opportunity_source_record_status_idx" ON "opportunity_source_record" USING btree ("source_id","status");