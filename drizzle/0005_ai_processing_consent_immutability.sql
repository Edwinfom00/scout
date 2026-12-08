CREATE TRIGGER "ai_processing_consent_decision_append_only"
  BEFORE UPDATE OR DELETE ON "public"."ai_processing_consent_decision"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
--> statement-breakpoint
CREATE TRIGGER "ai_processing_consent_decision_no_truncate"
  BEFORE TRUNCATE ON "public"."ai_processing_consent_decision"
  FOR EACH STATEMENT EXECUTE FUNCTION "public"."forbid_legal_consent_mutation"();
