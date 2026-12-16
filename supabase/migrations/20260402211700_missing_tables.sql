-- Tablas que existían en la base antigua pero no estaban en ninguna migración.
-- Necesarias para que las migraciones siguientes se apliquen en un proyecto nuevo.

CREATE TABLE IF NOT EXISTS public.status_transition_rules (
  created_at timestamptz DEFAULT now(),
  created_by uuid,
  entity_type text NOT NULL,
  from_status_type text NOT NULL,
  from_status_value text NOT NULL,
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean DEFAULT true,
  is_mandatory boolean,
  options jsonb,
  priority numeric DEFAULT 0,
  prompt_message_en text,
  prompt_message_es text NOT NULL,
  prompt_message_nl text,
  prompt_title_en text,
  prompt_title_es text NOT NULL,
  prompt_title_nl text,
  prompt_type text NOT NULL,
  suggests_status_type text,
  suggests_status_value text,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.status_transition_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage status_transition_rules" ON public.status_transition_rules;
CREATE POLICY "Admins manage status_transition_rules" ON public.status_transition_rules FOR ALL USING (public.is_admin_or_superadmin(auth.uid())) WITH CHECK (public.is_admin_or_superadmin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.contextual_help_messages (
  auto_show boolean,
  color text,
  content_en text,
  content_es text NOT NULL,
  content_nl text,
  context text NOT NULL,
  created_at timestamptz DEFAULT now(),
  created_by uuid,
  dismissible boolean,
  help_type text NOT NULL,
  icon text,
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean DEFAULT true,
  position text,
  priority numeric DEFAULT 0,
  related_docs_url text,
  related_video_url text,
  requires_role text,
  section text NOT NULL,
  title_en text,
  title_es text NOT NULL,
  title_nl text,
  trigger_on text,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.contextual_help_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage contextual_help_messages" ON public.contextual_help_messages;
CREATE POLICY "Admins manage contextual_help_messages" ON public.contextual_help_messages FOR ALL USING (public.is_admin_or_superadmin(auth.uid())) WITH CHECK (public.is_admin_or_superadmin(auth.uid()));

CREATE TABLE IF NOT EXISTS public.role_change_audit (
  changed_at timestamptz,
  changed_by uuid,
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  new_role text NOT NULL,
  previous_role text,
  reason text,
  user_id uuid NOT NULL
);
ALTER TABLE public.role_change_audit ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage role_change_audit" ON public.role_change_audit;
CREATE POLICY "Admins manage role_change_audit" ON public.role_change_audit FOR ALL USING (public.is_admin_or_superadmin(auth.uid())) WITH CHECK (public.is_admin_or_superadmin(auth.uid()));
