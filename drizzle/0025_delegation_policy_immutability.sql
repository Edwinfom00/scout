CREATE FUNCTION "public"."forbid_delegation_policy_version_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'delegation policy versions are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "delegation_policy_version_immutable"
  BEFORE UPDATE ON "public"."delegation_policy_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_delegation_policy_version_update"();
--> statement-breakpoint
CREATE FUNCTION "public"."forbid_delegation_policy_approval_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'delegation policy approvals are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "delegation_policy_approval_immutable"
  BEFORE UPDATE ON "public"."delegation_policy_approval"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_delegation_policy_approval_update"();
