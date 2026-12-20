BEGIN;

-- Server-only PostgREST RPC. The caller supplies normalized, validated data
-- and must reuse the same snapshot and access-token hash on retries.
CREATE FUNCTION public.save_lead_and_report(p_lead jsonb, p_report jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  contact public.leads%ROWTYPE;
  snapshot public.reports%ROWTYPE;
  saved public.reports%ROWTYPE;
  original public.leads%ROWTYPE;
  created boolean := false;
BEGIN
  IF jsonb_typeof(p_lead) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_report) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Expected lead and report objects' USING ERRCODE = '22023';
  END IF;

  -- Use the installed column types. Only the explicit INSERT lists below
  -- control persisted fields, including the FK and initial delivery state.
  contact := jsonb_populate_record(NULL::public.leads, p_lead);
  snapshot := jsonb_populate_record(NULL::public.reports, p_report);

  IF nullif(btrim(contact.email::text), '') IS NULL
     OR nullif(btrim(snapshot.idempotency_key::text), '') IS NULL
     OR nullif(btrim(snapshot.access_token_hash::text), '') IS NULL
     OR nullif(btrim(snapshot.pricing_version::text), '') IS NULL
     OR jsonb_typeof(to_jsonb(snapshot.workloads)) IS DISTINCT FROM 'array'
     OR to_jsonb(snapshot.workloads) = '[]'::jsonb
     OR jsonb_typeof(to_jsonb(snapshot.results)) IS DISTINCT FROM 'object'
     OR snapshot.current_monthly_cost IS NULL
     OR snapshot.optimized_monthly_cost IS NULL
     OR snapshot.annual_savings IS NULL THEN
    RAISE EXCEPTION 'Incomplete lead or report' USING ERRCODE = '22023';
  END IF;

  -- Serialize same-key submissions before inserting either row. The existing
  -- unique constraint remains the backstop for writes outside this RPC.
  PERFORM pg_advisory_xact_lock(hashtextextended(snapshot.idempotency_key::text, 0));
  SELECT r.* INTO saved FROM public.reports AS r
   WHERE r.idempotency_key = snapshot.idempotency_key;

  IF FOUND THEN
    IF saved.lead_id IS NULL THEN
      RAISE EXCEPTION 'Existing report has no associated lead' USING ERRCODE = 'PT409';
    END IF;

    SELECT l.* INTO STRICT original FROM public.leads AS l WHERE l.id = saved.lead_id;
    IF ROW(original.email, original.company_name, original.role, original.monthly_spend_band)
         IS DISTINCT FROM ROW(contact.email, contact.company_name, contact.role, contact.monthly_spend_band)
       OR saved.access_token_hash IS DISTINCT FROM snapshot.access_token_hash
       OR to_jsonb(saved.workloads) IS DISTINCT FROM to_jsonb(snapshot.workloads)
       OR to_jsonb(saved.results) IS DISTINCT FROM to_jsonb(snapshot.results)
       OR saved.current_monthly_cost IS DISTINCT FROM snapshot.current_monthly_cost
       OR saved.optimized_monthly_cost IS DISTINCT FROM snapshot.optimized_monthly_cost
       OR saved.annual_savings IS DISTINCT FROM snapshot.annual_savings
       OR saved.pricing_version IS DISTINCT FROM snapshot.pricing_version THEN
      RAISE EXCEPTION 'Idempotency key used with different data' USING ERRCODE = 'PT409';
    END IF;
  ELSE
    INSERT INTO public.leads (email, company_name, role, monthly_spend_band)
    VALUES (contact.email, contact.company_name, contact.role, contact.monthly_spend_band)
    RETURNING id INTO STRICT contact.id;

    -- Propagate all failures so the lead insert rolls back with the report.
    INSERT INTO public.reports (
      lead_id, access_token_hash, workloads, results, current_monthly_cost,
      optimized_monthly_cost, annual_savings, pricing_version, email_status, idempotency_key
    ) VALUES (
      contact.id, snapshot.access_token_hash, snapshot.workloads, snapshot.results,
      snapshot.current_monthly_cost, snapshot.optimized_monthly_cost,
      snapshot.annual_savings, snapshot.pricing_version, 'pending', snapshot.idempotency_key
    ) RETURNING * INTO STRICT saved;
    created := true;
  END IF;

  RETURN jsonb_build_object(
    'report_id', saved.id, 'lead_id', saved.lead_id,
    'email_status', saved.email_status, 'created', created
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.save_lead_and_report(jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_lead_and_report(jsonb, jsonb)
  TO service_role;

COMMIT;
