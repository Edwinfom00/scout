CREATE FUNCTION "public"."forbid_professional_profile_version_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'professional profile versions are immutable: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "professional_profile_version_immutable"
  BEFORE UPDATE ON "public"."professional_profile_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_professional_profile_version_update"();
