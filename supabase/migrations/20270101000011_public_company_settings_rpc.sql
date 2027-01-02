-- C4 Hospitality ERP - Migration 11: Public Company Settings RPC
-- Ensures anonymous visitors always receive live public contact details and policies
-- from public.company_settings (even if public_company_settings uses security_invoker = true),
-- without ever exposing notification_email or default_commission_percent.
-- Safe, repeatable, non-destructive migration.

CREATE OR REPLACE FUNCTION public.get_public_company_settings()
RETURNS TABLE (
  id TEXT,
  company_name TEXT,
  tagline TEXT,
  supporting_line TEXT,
  phone TEXT,
  whatsapp_number TEXT,
  email TEXT,
  office_address TEXT,
  business_hours TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  linkedin_url TEXT,
  booking_policy_summary TEXT,
  cancellation_policy_summary TEXT,
  payment_terms_summary TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cs.id,
    cs.company_name,
    cs.tagline,
    cs.supporting_line,
    cs.phone,
    cs.whatsapp_number,
    cs.email,
    cs.office_address,
    cs.business_hours,
    cs.instagram_url,
    cs.facebook_url,
    cs.linkedin_url,
    cs.booking_policy_summary,
    cs.cancellation_policy_summary,
    cs.payment_terms_summary
  FROM public.company_settings cs
  ORDER BY (cs.id = 'default') DESC, cs.updated_at DESC NULLS LAST
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_company_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_company_settings() TO anon, authenticated;

-- Ensure anon and authenticated can also read the public view where applicable
GRANT SELECT ON public.public_company_settings TO anon, authenticated;
