CREATE FUNCTION "public"."forbid_tool_connection_decision_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'tool connection decisions are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "tool_connection_decision_immutable"
  BEFORE UPDATE ON "public"."tool_connection_decision"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_tool_connection_decision_update"();
