DROP POLICY IF EXISTS "Anyone can place an order" ON public.orders;
CREATE POLICY "Anyone can place a valid order"
ON public.orders
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(btrim(customer_name)) BETWEEN 1 AND 120
  AND length(btrim(phone)) BETWEEN 1 AND 30
  AND length(btrim(address)) BETWEEN 1 AND 2000
  AND total >= 0
  AND payment_method = 'cod'
  AND status = 'pending'
  AND CASE
    WHEN jsonb_typeof(items) = 'array'
      THEN jsonb_array_length(items) BETWEEN 1 AND 100
    ELSE false
  END
);