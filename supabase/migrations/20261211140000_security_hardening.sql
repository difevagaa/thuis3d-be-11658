-- =====================================================================
-- Endurecimiento de seguridad de tienda y pagos (Thuis3D, 11/12/2026)
-- =====================================================================

-- Contexto de confianza: service role, admin/superadmin o una función segura que lo active
CREATE OR REPLACE FUNCTION public.is_trusted_context()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(auth.role(), '') = 'service_role'
      OR coalesce(current_setting('app.trusted', true), '') = 'on'
      OR (auth.uid() IS NOT NULL AND public.is_admin_or_superadmin(auth.uid()));
$$;

-- ---------------------------------------------------------------------
-- 1) Un cliente no puede crear pedidos/facturas "pagados" desde el navegador
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_payment_status()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.is_trusted_context() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.payment_status := 'pending';
  ELSIF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    NEW.payment_status := OLD.payment_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_order_payment ON public.orders;
CREATE TRIGGER trg_guard_order_payment BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_payment_status();

DROP TRIGGER IF EXISTS trg_guard_invoice_payment ON public.invoices;
CREATE TRIGGER trg_guard_invoice_payment BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.guard_payment_status();

-- ---------------------------------------------------------------------
-- 2) Facturas y sesiones de pago de invitados ya no son visibles para cualquiera
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view invoices" ON public.invoices;
DROP POLICY IF EXISTS "Anyone can manage checkout sessions" ON public.checkout_sessions;

-- ---------------------------------------------------------------------
-- 3) Líneas de pedido: solo en pedidos propios (antes: cualquiera en cualquier pedido)
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can create items in own orders" ON public.order_items;
CREATE POLICY "Users can create items in own orders" ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid())
              OR public.is_admin_or_superadmin(auth.uid()));

-- ---------------------------------------------------------------------
-- 4) Tarjetas regalo: nadie puede crear tarjetas activas con saldo inventado
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_gift_card_insert()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.is_trusted_context() THEN
    RETURN NEW;
  END IF;
  -- Compra por cliente: queda inactiva hasta que el admin confirme el pago
  NEW.is_active := false;
  NEW.current_balance := NEW.initial_amount;
  NEW.buyer_id := auth.uid();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_gift_card_insert ON public.gift_cards;
CREATE TRIGGER trg_guard_gift_card_insert BEFORE INSERT ON public.gift_cards
  FOR EACH ROW EXECUTE FUNCTION public.guard_gift_card_insert();

-- Consultar una tarjeta por su código (quien tiene el código puede ver su saldo)
CREATE OR REPLACE FUNCTION public.get_gift_card_by_code(p_code text)
RETURNS TABLE (id uuid, code text, current_balance numeric, expires_at timestamptz, is_active boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT g.id, g.code, g.current_balance, g.expires_at, g.is_active
  FROM public.gift_cards g
  WHERE upper(g.code) = upper(trim(p_code))
    AND g.is_active = true
    AND g.deleted_at IS NULL
  LIMIT 1;
$$;

CREATE TABLE IF NOT EXISTS public.gift_card_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_card_id uuid NOT NULL REFERENCES public.gift_cards(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid,
  amount numeric NOT NULL CHECK (amount > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gift_card_id, order_id)
);
ALTER TABLE public.gift_card_redemptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins view redemptions" ON public.gift_card_redemptions;
CREATE POLICY "Admins view redemptions" ON public.gift_card_redemptions
  FOR SELECT USING (public.is_admin_or_superadmin(auth.uid()) OR user_id = auth.uid());

-- Canjear saldo de forma atómica y, si cubre todo el pedido, marcarlo pagado
CREATE OR REPLACE FUNCTION public.redeem_gift_card(p_code text, p_amount numeric, p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_card public.gift_cards%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_amount numeric;
  v_due numeric;
  v_paid boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'invalid amount'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND OR (v_order.user_id IS DISTINCT FROM auth.uid() AND NOT public.is_admin_or_superadmin(auth.uid())) THEN
    RAISE EXCEPTION 'order not found';
  END IF;

  SELECT * INTO v_card FROM public.gift_cards
   WHERE upper(code) = upper(trim(p_code)) AND is_active = true AND deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'gift card not valid'; END IF;
  IF v_card.expires_at IS NOT NULL AND v_card.expires_at < now() THEN RAISE EXCEPTION 'gift card expired'; END IF;
  IF EXISTS (SELECT 1 FROM public.gift_card_redemptions WHERE gift_card_id = v_card.id AND order_id = p_order_id) THEN
    RAISE EXCEPTION 'already redeemed for this order';
  END IF;

  v_amount := least(p_amount, v_card.current_balance);
  IF v_amount <= 0 THEN RAISE EXCEPTION 'no balance'; END IF;

  PERFORM set_config('app.trusted', 'on', true);
  UPDATE public.gift_cards SET current_balance = current_balance - v_amount WHERE id = v_card.id;
  INSERT INTO public.gift_card_redemptions (gift_card_id, order_id, user_id, amount)
  VALUES (v_card.id, p_order_id, auth.uid(), v_amount);

  -- Importe pendiente del pedido sin contar la tarjeta
  v_due := coalesce(v_order.subtotal, 0) + coalesce(v_order.tax, 0) + coalesce(v_order.shipping, 0)
           - greatest(0, coalesce(v_order.discount, 0) - v_amount);
  IF v_amount + 0.01 >= v_due THEN
    UPDATE public.orders SET payment_status = 'paid' WHERE id = p_order_id;
    UPDATE public.invoices SET payment_status = 'paid' WHERE order_id = p_order_id;
    v_paid := true;
  END IF;
  PERFORM set_config('app.trusted', 'off', true);

  RETURN jsonb_build_object('redeemed', v_amount, 'balance', v_card.current_balance - v_amount, 'order_paid', v_paid);
END;
$$;

-- ---------------------------------------------------------------------
-- 5) Cupones: no se pueden listar; se validan por código
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Users can view their reward coupons" ON public.coupons;
CREATE POLICY "Users can view their reward coupons" ON public.coupons
  FOR SELECT TO authenticated
  USING (
    (is_loyalty_reward = true AND points_required IS NOT NULL AND is_active = true AND deleted_at IS NULL)
    OR EXISTS (SELECT 1 FROM public.loyalty_redemptions lr WHERE lr.coupon_code = coupons.code AND lr.user_id = auth.uid())
  );

CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text)
RETURNS SETOF public.coupons
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT * FROM public.coupons
  WHERE upper(code) = upper(trim(p_code)) AND is_active = true AND deleted_at IS NULL
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_first_purchase_coupon()
RETURNS TABLE (code text, discount_type text, discount_value numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.code, c.discount_type, c.discount_value FROM public.coupons c
  WHERE c.is_active = true AND c.deleted_at IS NULL AND c.code ILIKE '%FIRST%'
    AND (c.expires_at IS NULL OR c.expires_at > now())
  ORDER BY c.created_at DESC LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.increment_coupon_use(p_code text)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.coupons SET times_used = coalesce(times_used, 0) + 1
  WHERE upper(code) = upper(trim(p_code)) AND auth.uid() IS NOT NULL;
$$;

-- ---------------------------------------------------------------------
-- 6) Cotizaciones: sin inserciones anónimas (la web exige iniciar sesión)
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can insert quotes" ON public.quotes;

GRANT EXECUTE ON FUNCTION public.get_gift_card_by_code(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_gift_card(text, numeric, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_first_purchase_coupon() TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_coupon_use(text) TO authenticated;

-- ---------------------------------------------------------------------
-- 7) Los clientes necesitan saber a qué admins escribir (mensajes/notificaciones)
--    sin poder leer la tabla de roles completa
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_ids()
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT DISTINCT user_id FROM public.user_roles
  WHERE role IN ('admin', 'superadmin') AND auth.uid() IS NOT NULL;
$$;
GRANT EXECUTE ON FUNCTION public.get_admin_ids() TO authenticated;
