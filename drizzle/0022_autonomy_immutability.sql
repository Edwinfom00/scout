CREATE FUNCTION "public"."forbid_delegation_mode_selection_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'delegation mode selections are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "delegation_mode_selection_immutable"
  BEFORE UPDATE ON "public"."delegation_mode_selection"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_delegation_mode_selection_update"();
--> statement-breakpoint
CREATE FUNCTION "public"."forbid_action_class_decision_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'action class decisions are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "action_class_decision_immutable"
  BEFORE UPDATE ON "public"."action_class_decision"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_action_class_decision_update"();
--> statement-breakpoint
CREATE FUNCTION "public"."forbid_communication_template_version_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'communication template versions are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "communication_template_version_immutable"
  BEFORE UPDATE ON "public"."communication_template_version"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_communication_template_version_update"();
