-- Archivos de litofanías (STL/ZIP/PNG): bucket propio, sin restricción de tipo, hasta 50 MB
INSERT INTO storage.buckets (id, name, public) VALUES ('lithophany-files', 'lithophany-files', true)
ON CONFLICT (id) DO NOTHING;
UPDATE storage.buckets SET allowed_mime_types = NULL, file_size_limit = 52428800 WHERE id = 'lithophany-files';
