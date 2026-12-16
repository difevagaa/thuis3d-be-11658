-- Ajustes base que el panel necesita (solo si no existen)
INSERT INTO public.support_detection_settings (overhang_angle_threshold)
SELECT 45 WHERE NOT EXISTS (SELECT 1 FROM public.support_detection_settings);

-- IVA de Bélgica (tipo general 21 %); se puede cambiar en Admin → Configuración IVA
INSERT INTO public.site_settings (setting_key, setting_value, setting_group)
VALUES ('tax_enabled', 'true', 'tax'), ('tax_rate', '21', 'tax')
ON CONFLICT (setting_key) DO NOTHING;

-- Portada: diseño Thuis3D por defecto
INSERT INTO public.site_settings (setting_key, setting_value, setting_group)
VALUES ('home_layout', 'design', 'content')
ON CONFLICT (setting_key) DO NOTHING;
