CREATE FUNCTION "public"."forbid_resume_record_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'resume versions and approvals are immutable: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "resume_version_immutable"
  BEFORE UPDATE ON "public"."resume_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_resume_record_update"();
--> statement-breakpoint
CREATE TRIGGER "resume_approval_immutable"
  BEFORE UPDATE ON "public"."resume_approval"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_resume_record_update"();
