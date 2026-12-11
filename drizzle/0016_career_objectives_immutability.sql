CREATE FUNCTION "public"."forbid_career_objectives_version_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'career objectives versions are immutable: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "career_objectives_version_immutable"
  BEFORE UPDATE ON "public"."career_objectives_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_career_objectives_version_update"();
