CREATE TABLE "geographic_target_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "geographic_target_version_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"schema_version" integer NOT NULL,
	"target" jsonb NOT NULL,
	"place_data_version" text NOT NULL,
	"content_hash" text NOT NULL,
	"session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "geographic_target_version_sequence_unique" UNIQUE("sequence"),
	CONSTRAINT "geographic_target_version_user_version_unique" UNIQUE("user_id","version"),
	CONSTRAINT "geographic_target_version_version_check" CHECK ("geographic_target_version"."version" >= 1),
	CONSTRAINT "geographic_target_version_schema_version_check" CHECK ("geographic_target_version"."schema_version" >= 1),
	CONSTRAINT "geographic_target_version_content_hash_check" CHECK ("geographic_target_version"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "geographic_target_version_target_check" CHECK (jsonb_typeof("geographic_target_version"."target") = 'object'),
	CONSTRAINT "geographic_target_version_place_data_version_check" CHECK (char_length("geographic_target_version"."place_data_version") between 1 and 128)
);
--> statement-breakpoint
ALTER TABLE "geographic_target_version" ADD CONSTRAINT "geographic_target_version_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "geographic_target_version_user_sequence_idx" ON "geographic_target_version" USING btree ("user_id","sequence");