CREATE FUNCTION "public"."forbid_legal_consent_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'legal consent records are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "legal_acceptance_append_only"
  BEFORE UPDATE OR DELETE ON "public"."legal_acceptance"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
--> statement-breakpoint
CREATE TRIGGER "legal_acceptance_no_truncate"
  BEFORE TRUNCATE ON "public"."legal_acceptance"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
--> statement-breakpoint
CREATE TRIGGER "legal_acceptance_revocation_append_only"
  BEFORE UPDATE OR DELETE ON "public"."legal_acceptance_revocation"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
--> statement-breakpoint
CREATE TRIGGER "legal_acceptance_revocation_no_truncate"
  BEFORE TRUNCATE ON "public"."legal_acceptance_revocation"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
