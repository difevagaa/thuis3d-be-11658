-- Estudio de litofanías: estados válidos, ajustes de precio y permisos del admin

-- 1) El estado 'pending' que usa la web no estaba permitido: los pedidos fallaban siempre
ALTER TABLE public.lithophany_orders DROP CONSTRAINT IF EXISTS lithophany_orders_status_check;
ALTER TABLE public.lithophany_orders ADD CONSTRAINT lithophany_orders_status_check
  CHECK (status IN ('draft','pending','processing','processed','ready','paid','printing','shipped','completed','cancelled'));

-- 2) Ajustes de precio de litofanías (editables en Admin → Calculadora)
INSERT INTO public.printing_calculator_settings (setting_key, setting_value) VALUES
  ('lithophane_base_fee', '6'::jsonb),
  ('lithophane_minimum_price', '15'::jsonb),
  ('lithophane_profit_multiplier', '3'::jsonb),
  ('lithophane_color_multiplier', '1.35'::jsonb),
  ('lithophane_allow_customer_download', 'false'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

-- 3) Los admins pueden borrar pedidos de litofanía y los usuarios vincularlos a su pedido
DROP POLICY IF EXISTS "Admins can delete lithophany orders" ON public.lithophany_orders;
CREATE POLICY "Admins can delete lithophany orders" ON public.lithophany_orders
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_lithophany_orders_order_id ON public.lithophany_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_lithophany_orders_user_id ON public.lithophany_orders(user_id);
