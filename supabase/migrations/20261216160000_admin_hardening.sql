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
