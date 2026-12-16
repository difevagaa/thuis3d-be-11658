-- Fidelización sin configurar (tabla loyalty_settings vacía) rompía TODOS los pagos:
-- se intentaba guardar "puntos = NULL" y la base de datos rechazaba marcar el pedido como pagado.
CREATE OR REPLACE FUNCTION public.award_loyalty_points(p_user_id uuid, p_order_amount numeric, p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_points_per_dollar numeric;
  v_is_enabled boolean;
  v_points_to_add integer;
BEGIN
  SELECT points_per_dollar, is_enabled INTO v_points_per_dollar, v_is_enabled
  FROM loyalty_settings ORDER BY created_at LIMIT 1;

  IF NOT COALESCE(v_is_enabled, false) OR v_points_per_dollar IS NULL OR p_user_id IS NULL THEN
    RETURN;  -- programa desactivado o sin configurar
  END IF;

  v_points_to_add := FLOOR(COALESCE(p_order_amount, 0) * v_points_per_dollar);
  IF COALESCE(v_points_to_add, 0) <= 0 THEN
    RETURN;
  END IF;

  INSERT INTO loyalty_points (user_id, points_balance, lifetime_points)
  VALUES (p_user_id, v_points_to_add, v_points_to_add)
  ON CONFLICT (user_id) DO UPDATE SET
    points_balance = loyalty_points.points_balance + v_points_to_add,
    lifetime_points = loyalty_points.lifetime_points + v_points_to_add,
    updated_at = NOW();
END;
$function$;

CREATE OR REPLACE FUNCTION public.remove_loyalty_points(p_user_id uuid, p_order_amount numeric, p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_points_per_dollar numeric;
  v_points_to_remove integer;
BEGIN
  SELECT points_per_dollar INTO v_points_per_dollar FROM loyalty_settings ORDER BY created_at LIMIT 1;
  v_points_to_remove := FLOOR(COALESCE(p_order_amount, 0) * COALESCE(v_points_per_dollar, 0));
  IF COALESCE(v_points_to_remove, 0) <= 0 THEN
    RETURN;
  END IF;
  UPDATE loyalty_points
  SET points_balance = GREATEST(0, points_balance - v_points_to_remove), updated_at = NOW()
  WHERE user_id = p_user_id;
END;
$function$;

-- El cliente puede anular su propio pedido pendiente si el pago falló a mitad
CREATE OR REPLACE FUNCTION public.cancel_own_pending_order(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH upd AS (
    UPDATE public.orders SET deleted_at = now()
    WHERE id = p_order_id AND user_id = auth.uid()
      AND coalesce(payment_status, 'pending') = 'pending' AND deleted_at IS NULL
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM upd);
$$;
GRANT EXECUTE ON FUNCTION public.cancel_own_pending_order(uuid) TO authenticated;
