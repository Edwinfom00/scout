CREATE FUNCTION "public"."guard_opportunity_feedback_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.retracted_at IS NULL
    AND NEW.retracted_at IS NOT NULL
    AND (NEW.id, NEW.sequence, NEW.user_id, NEW.opportunity_id, NEW.kind, NEW.opportunity_version, NEW.organization_key, NEW.country_codes, NEW.evaluation_version, NEW.score, NEW.session_id, NEW.created_at)
      IS NOT DISTINCT FROM
      (OLD.id, OLD.sequence, OLD.user_id, OLD.opportunity_id, OLD.kind, OLD.opportunity_version, OLD.organization_key, OLD.country_codes, OLD.evaluation_version, OLD.score, OLD.session_id, OLD.created_at)
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'opportunity feedback is append-only: only a single retraction is allowed on %', TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "opportunity_feedback_append_only"
  BEFORE UPDATE ON "public"."opportunity_feedback"
  FOR EACH ROW EXECUTE FUNCTION "public"."guard_opportunity_feedback_update"();
--> statement-breakpoint
CREATE FUNCTION "public"."guard_autonomous_usage_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.state = 'reserved'
    AND NEW.state IN ('settled', 'released')
    AND (NEW.id, NEW.user_id, NEW.period_start, NEW.work_kind, NEW.work_id, NEW.reserved_seconds, NEW.created_at)
      IS NOT DISTINCT FROM
      (OLD.id, OLD.user_id, OLD.period_start, OLD.work_kind, OLD.work_id, OLD.reserved_seconds, OLD.created_at)
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'autonomous usage is append-only: a reservation can be settled or released once on %', TG_TABLE_NAME
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "autonomous_usage_settle_once"
  BEFORE UPDATE ON "public"."autonomous_usage"
  FOR EACH ROW EXECUTE FUNCTION "public"."guard_autonomous_usage_update"();
