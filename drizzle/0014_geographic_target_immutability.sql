CREATE FUNCTION "public"."forbid_geographic_target_version_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'geographic target versions are immutable: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "geographic_target_version_immutable"
  BEFORE UPDATE ON "public"."geographic_target_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_geographic_target_version_update"();
