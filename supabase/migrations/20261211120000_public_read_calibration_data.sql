-- La calculadora 3D se ejecuta en el navegador del cliente y necesita leer las
-- calibraciones activas para usar datos reales. Antes solo los admins podían leerlas,
-- así que los clientes recibían precios distintos a los que veía el administrador.
DROP POLICY IF EXISTS "Anyone can view active calibration materials" ON public.calibration_materials;
CREATE POLICY "Anyone can view active calibration materials"
  ON public.calibration_materials FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Anyone can view calibration tests" ON public.calibration_tests;
CREATE POLICY "Anyone can view calibration tests"
  ON public.calibration_tests FOR SELECT
  USING (true);
