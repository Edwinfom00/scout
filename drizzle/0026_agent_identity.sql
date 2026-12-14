CREATE TABLE "agent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_user_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "agent_state_transition" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agent_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"from_state" text,
	"to_state" text NOT NULL,
	"reason" text NOT NULL,
	"evidence" jsonb,
	"readiness_fingerprint" text,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_state_transition_agent_position_unique" UNIQUE("agent_id","position"),
	CONSTRAINT "agent_state_transition_position_check" CHECK ("agent_state_transition"."position" >= 1),
	CONSTRAINT "agent_state_transition_first_check" CHECK (("agent_state_transition"."position" = 1) = ("agent_state_transition"."from_state" is null)),
	CONSTRAINT "agent_state_transition_state_check" CHECK ("agent_state_transition"."to_state" in ('provisioned', 'ready', 'paused', 'suspended', 'deleting', 'deleted') and ("agent_state_transition"."from_state" is null or "agent_state_transition"."from_state" in ('provisioned', 'ready', 'paused', 'suspended', 'deleting', 'deleted'))),
	CONSTRAINT "agent_state_transition_reason_check" CHECK ("agent_state_transition"."reason" in ('provisioned', 'readiness_passed')),
	CONSTRAINT "agent_state_transition_readiness_check" CHECK (("agent_state_transition"."to_state" = 'ready') = ("agent_state_transition"."evidence" is not null and coalesce("agent_state_transition"."readiness_fingerprint" ~ '^[0-9a-f]{64}$', false)))
);
--> statement-breakpoint
ALTER TABLE "agent" ADD CONSTRAINT "agent_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_state_transition" ADD CONSTRAINT "agent_state_transition_agent_id_agent_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agent"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_state_transition" ADD CONSTRAINT "agent_state_transition_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_state_transition_user_idx" ON "agent_state_transition" USING btree ("user_id");