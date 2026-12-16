-- Avisar de mensajes nuevos a todos los administradores (también "superadmin");
-- antes solo se buscaba el rol "admin" y el aviso podía perderse.
CREATE OR REPLACE FUNCTION public.notify_message_received()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.is_admin_message = false THEN
    INSERT INTO notifications (user_id, type, title, message, link)
    SELECT DISTINCT ur.user_id, 'new_message', '💬 Nuevo mensaje de cliente',
           'De: ' || coalesce(NEW.sender_name, '') || ' - ' || SUBSTRING(coalesce(NEW.message, ''), 1, 100),
           '/admin/messages'
    FROM user_roles ur
    WHERE ur.role IN ('admin', 'superadmin')
      AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = ur.user_id);
  ELSIF NEW.user_id IS NOT NULL AND EXISTS (SELECT 1 FROM auth.users WHERE id = NEW.user_id) THEN
    INSERT INTO notifications (user_id, type, title, message, link)
    VALUES (NEW.user_id, 'admin_reply', '💬 Respuesta del equipo de soporte',
            SUBSTRING(coalesce(NEW.message, ''), 1, 100), '/mis-mensajes');
  END IF;
  RETURN NEW;
END;
$function$;
