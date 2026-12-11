CREATE TABLE "currency" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"numeric_code" text,
	"minor_units" integer,
	"country_codes" text[] NOT NULL,
	"source_published_on" text NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "currency_code_check" CHECK ("currency"."code" ~ '^[A-Z]{3}$'),
	CONSTRAINT "currency_minor_units_check" CHECK ("currency"."minor_units" is null or "currency"."minor_units" between 0 and 4),
	CONSTRAINT "currency_name_check" CHECK (char_length("currency"."name") between 1 and 120)
);
