ALTER TABLE public.visitor_reports
  ADD COLUMN city text,
  ADD COLUMN country text,
  ADD COLUMN latitude double precision,
  ADD COLUMN longitude double precision,
  ADD CONSTRAINT visitor_reports_city_length
    CHECK (city IS NULL OR char_length(city) <= 100),
  ADD CONSTRAINT visitor_reports_country_length
    CHECK (country IS NULL OR char_length(country) <= 100),
  ADD CONSTRAINT visitor_reports_coordinates_pair_and_range
    CHECK (
      (latitude IS NULL AND longitude IS NULL)
      OR (
        latitude IS NOT NULL
        AND longitude IS NOT NULL
        AND latitude BETWEEN -90 AND 90
        AND longitude BETWEEN -180 AND 180
      )
    );