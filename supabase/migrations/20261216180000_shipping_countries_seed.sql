-- Sin países de envío el cliente no puede terminar ninguna compra.
-- Bélgica activa (coste: el de "Gestión de envíos"); países vecinos listos para activar.
INSERT INTO public.shipping_countries (country_code, country_name, shipping_cost, is_enabled)
SELECT v.code, v.name, NULL, v.enabled
FROM (VALUES ('BE','Bélgica',true), ('NL','Países Bajos',false), ('LU','Luxemburgo',false),
             ('FR','Francia',false), ('DE','Alemania',false)) AS v(code, name, enabled)
WHERE NOT EXISTS (SELECT 1 FROM public.shipping_countries s WHERE s.country_code = v.code);
