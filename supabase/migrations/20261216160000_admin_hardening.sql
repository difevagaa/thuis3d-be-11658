-- Revisión del panel de administración (16/12/2026)

-- 1) Los clientes no pueden cambiar campos que solo gestiona el administrador
--    (bloqueos, motivo, PIN de administrador)
CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin_or_superadmin(auth.uid()) THEN
    RETURN NEW;
  END IF;
  NEW.is_blocked      := OLD.is_blocked;
  NEW.blocked_at      := OLD.blocked_at;
  NEW.blocked_reason  := OLD.blocked_reason;
  NEW.reviews_blocked := OLD.reviews_blocked;
  NEW.admin_pin       := OLD.admin_pin;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_admin_fields ON public.profiles;
CREATE TRIGGER protect_profile_admin_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_admin_fields();

-- 2) Auditoría de cambios de rol: solo la escriben administradores
DROP POLICY IF EXISTS "System can insert role change audit" ON public.role_change_audit;
DROP POLICY IF EXISTS "Admins can insert role change audit" ON public.role_change_audit;
CREATE POLICY "Admins can insert role change audit" ON public.role_change_audit
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_or_superadmin(auth.uid()));

-- 3) Rol "admin" personalizado: rutas reales del panel (las antiguas no existían)
UPDATE public.custom_roles
SET allowed_pages = ARRAY['/admin/dashboard','/admin/productos','/admin/pedidos','/admin/cotizaciones',
  '/admin/usuarios','/admin/blog','/admin/gift-cards','/admin/facturas','/admin/messages',
  '/admin/visitantes','/admin/materiales','/admin/colores','/admin/categorias','/admin/roles','/admin/estados']
WHERE name = 'admin';

UPDATE public.custom_roles
SET allowed_pages = ARRAY['/admin/dashboard','/admin/blog','/admin/messages','/admin/reviews']
WHERE name = 'moderator';

-- 4) Boletín: evitar correos duplicados
CREATE UNIQUE INDEX IF NOT EXISTS email_subscribers_email_lower_idx
  ON public.email_subscribers (lower(email));

-- 5) Relaciones que usa el panel de fidelización (antes la lista de usuarios con puntos
--    salía vacía y "Mi cuenta" no mostraba los cupones canjeados)
DELETE FROM public.loyalty_points lp WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = lp.user_id);
ALTER TABLE public.loyalty_points DROP CONSTRAINT IF EXISTS loyalty_points_user_id_fkey;
ALTER TABLE public.loyalty_points
  ADD CONSTRAINT loyalty_points_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

UPDATE public.loyalty_redemptions r SET coupon_code = NULL
  WHERE coupon_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.coupons c WHERE c.code = r.coupon_code);
ALTER TABLE public.loyalty_redemptions DROP CONSTRAINT IF EXISTS loyalty_redemptions_coupon_code_fkey;
ALTER TABLE public.loyalty_redemptions
  ADD CONSTRAINT loyalty_redemptions_coupon_code_fkey FOREIGN KEY (coupon_code) REFERENCES public.coupons(code)
  ON UPDATE CASCADE ON DELETE SET NULL;

-- 6) Roles personalizados con efecto real: si un rol tiene marcada una página del panel,
--    también puede gestionar en la base de datos los datos de esa página.
CREATE OR REPLACE FUNCTION public.can_admin_page(_page text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_admin_or_superadmin(auth.uid())
      OR EXISTS (
        SELECT 1
        FROM public.user_roles ur
        JOIN public.custom_roles cr ON cr.name = ur.role::text
        WHERE ur.user_id = auth.uid()
          AND ur.role::text NOT IN ('client')
          AND _page = ANY (cr.allowed_pages)
      )
$$;

DO $$
DECLARE
  m record;
BEGIN
  FOR m IN SELECT * FROM (VALUES
    ('blog_posts','/admin/blog'), ('blog_categories','/admin/blog'),
    ('gallery_items','/admin/galeria'), ('reviews','/admin/reviews'), ('messages','/admin/messages'),
    ('products','/admin/productos'), ('product_images','/admin/productos'),
    ('categories','/admin/categorias'), ('materials','/admin/materiales'), ('colors','/admin/colores'),
    ('orders','/admin/pedidos'), ('order_items','/admin/pedidos'),
    ('quotes','/admin/cotizaciones'), ('invoices','/admin/facturas'), ('invoice_items','/admin/facturas'),
    ('gift_cards','/admin/gift-cards'), ('coupons','/admin/coupons'),
    ('order_statuses','/admin/estados'), ('quote_statuses','/admin/estados')
  ) AS v(tbl, page)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Role page access" ON public.%I', m.tbl);
    EXECUTE format('CREATE POLICY "Role page access" ON public.%I FOR ALL TO authenticated USING (public.can_admin_page(%L)) WITH CHECK (public.can_admin_page(%L))', m.tbl, m.page, m.page);
  END LOOP;
END $$;

-- Usuarios: quien tenga la página "Usuarios" puede ver los perfiles (no cambiar roles)
DROP POLICY IF EXISTS "Role page access" ON public.profiles;
CREATE POLICY "Role page access" ON public.profiles FOR SELECT TO authenticated USING (public.can_admin_page('/admin/usuarios'));

-- 7) Quien gestiona Pedidos o Facturas por su rol también puede marcar pagos
CREATE OR REPLACE FUNCTION public.is_trusted_context()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(auth.role(), '') = 'service_role'
      OR coalesce(current_setting('app.trusted', true), '') = 'on'
      OR (auth.uid() IS NOT NULL AND (
            public.is_admin_or_superadmin(auth.uid())
         OR public.can_admin_page('/admin/pedidos')
         OR public.can_admin_page('/admin/facturas')));
$$;
