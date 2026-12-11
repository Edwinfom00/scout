CREATE TABLE "tool_connection_decision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "tool_connection_decision_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"toolkit" text NOT NULL,
	"decision" text NOT NULL,
	"access" text[] NOT NULL,
	"catalog_version" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tool_connection_decision_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "tool_connection_decision_toolkit_check" CHECK ("tool_connection_decision"."toolkit" in ('gmail', 'outlook', 'googlecalendar', 'github', 'slack', 'linkedin')),
	CONSTRAINT "tool_connection_decision_decision_check" CHECK ("tool_connection_decision"."decision" in ('authorized', 'connected', 'skipped', 'deferred', 'disconnected')),
	CONSTRAINT "tool_connection_decision_access_check" CHECK ("tool_connection_decision"."access" <@ array['read', 'act']::text[]),
	CONSTRAINT "tool_connection_decision_authorized_access_check" CHECK ("tool_connection_decision"."decision" not in ('authorized', 'connected') or cardinality("tool_connection_decision"."access") >= 1)
);
--> statement-breakpoint
ALTER TABLE "tool_connection_decision" ADD CONSTRAINT "tool_connection_decision_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tool_connection_decision_user_sequence_idx" ON "tool_connection_decision" USING btree ("user_id","sequence");