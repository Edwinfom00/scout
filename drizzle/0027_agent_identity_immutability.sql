CREATE FUNCTION "public"."forbid_agent_identity_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'agent identities and state transitions are append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "agent_immutable"
  BEFORE UPDATE ON "public"."agent"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_agent_identity_update"();
--> statement-breakpoint
CREATE TRIGGER "agent_state_transition_immutable"
  BEFORE UPDATE ON "public"."agent_state_transition"
  FOR EACH ROW EXECUTE FUNCTION "public"."forbid_agent_identity_update"();
