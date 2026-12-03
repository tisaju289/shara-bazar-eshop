CREATE TABLE public.visitor_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid NOT NULL,
  session_id uuid NOT NULL UNIQUE,
  device_type text NOT NULL,
  operating_system text NOT NULL,
  browser text NOT NULL,
  traffic_source text NOT NULL,
  referrer_host text NOT NULL DEFAULT '',
  landing_path text NOT NULL,
  utm_source text NOT NULL DEFAULT '',
  utm_medium text NOT NULL DEFAULT '',
  utm_campaign text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT visitor_reports_device_type_length CHECK (char_length(device_type) BETWEEN 1 AND 20),
  CONSTRAINT visitor_reports_os_length CHECK (char_length(operating_system) BETWEEN 1 AND 40),
  CONSTRAINT visitor_reports_browser_length CHECK (char_length(browser) BETWEEN 1 AND 40),
  CONSTRAINT visitor_reports_source_length CHECK (char_length(traffic_source) BETWEEN 1 AND 80),
  CONSTRAINT visitor_reports_referrer_length CHECK (char_length(referrer_host) <= 255),
  CONSTRAINT visitor_reports_landing_length CHECK (char_length(landing_path) BETWEEN 1 AND 500),
  CONSTRAINT visitor_reports_utm_source_length CHECK (char_length(utm_source) <= 120),
  CONSTRAINT visitor_reports_utm_medium_length CHECK (char_length(utm_medium) <= 120),
  CONSTRAINT visitor_reports_utm_campaign_length CHECK (char_length(utm_campaign) <= 200)
);
GRANT INSERT ON public.visitor_reports TO anon, authenticated;
GRANT SELECT ON public.visitor_reports TO authenticated;
GRANT ALL ON public.visitor_reports TO service_role;
ALTER TABLE public.visitor_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can add minimal session reports"
  ON public.visitor_reports FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(btrim(device_type)) BETWEEN 1 AND 20
    AND char_length(btrim(operating_system)) BETWEEN 1 AND 40
    AND char_length(btrim(browser)) BETWEEN 1 AND 40
    AND char_length(btrim(traffic_source)) BETWEEN 1 AND 80
    AND char_length(btrim(referrer_host)) <= 255
    AND char_length(btrim(landing_path)) BETWEEN 1 AND 500
    AND char_length(btrim(utm_source)) <= 120
    AND char_length(btrim(utm_medium)) <= 120
    AND char_length(btrim(utm_campaign)) <= 200
    AND created_at >= now() - interval '1 hour'
    AND created_at <= now() + interval '1 minute'
  );
CREATE POLICY "Admins can read visitor session reports"
  ON public.visitor_reports FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX visitor_reports_created_at_idx ON public.visitor_reports (created_at DESC);
CREATE INDEX visitor_reports_visitor_created_idx ON public.visitor_reports (visitor_id, created_at DESC);
CREATE INDEX visitor_reports_source_created_idx ON public.visitor_reports (traffic_source, created_at DESC);