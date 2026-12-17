-- Registro de errores de la web (para encontrar fallos que solo ven algunos visitantes)
CREATE TABLE IF NOT EXISTS public.client_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid DEFAULT auth.uid(),
  message text,
  stack text,
  url text,
  user_agent text
);
ALTER TABLE public.client_errors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can report errors" ON public.client_errors;
CREATE POLICY "Anyone can report errors" ON public.client_errors FOR INSERT TO anon, authenticated
  WITH CHECK (length(coalesce(message,'')) <= 600 AND length(coalesce(stack,'')) <= 4500);
DROP POLICY IF EXISTS "Admins read errors" ON public.client_errors;
CREATE POLICY "Admins read errors" ON public.client_errors FOR SELECT TO authenticated
  USING (public.is_admin_or_superadmin(auth.uid()));
DROP POLICY IF EXISTS "Admins delete errors" ON public.client_errors;
CREATE POLICY "Admins delete errors" ON public.client_errors FOR DELETE TO authenticated
  USING (public.is_admin_or_superadmin(auth.uid()));
