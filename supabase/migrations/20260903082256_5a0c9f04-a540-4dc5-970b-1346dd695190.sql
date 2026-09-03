REVOKE INSERT, UPDATE, DELETE ON public.payments FROM authenticated;
REVOKE ALL ON public.payments FROM anon;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;