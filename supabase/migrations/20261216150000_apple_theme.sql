-- Nuevo estilo visual (tipo Apple): paleta "apple", tipografía Inter y colores neutros.
-- El admin puede cambiarlo después desde "Personalizar sitio".
INSERT INTO public.site_customization (site_name, primary_color, secondary_color)
SELECT 'Thuis3D', '#0071E3', '#F5F5F7'
WHERE NOT EXISTS (SELECT 1 FROM public.site_customization);

UPDATE public.site_customization SET
  theme_preset       = 'apple',
  font_heading       = 'Inter',
  font_body          = 'Inter',
  primary_color      = '#0071E3',
  secondary_color    = '#F5F5F7',
  background_color   = '#FFFFFF',
  home_hero_bg_color = '#F5F5F7',
  card_bg_color      = '#FFFFFF',
  border_radius      = '0.875rem',
  updated_at         = now();
