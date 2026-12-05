-- Gate 1: delivery. Default is direct (origin file, no copy kept). Our own storage or proxying needs explicit recorded permission.
ALTER TABLE stored_files ADD COLUMN redistribution_permission text NOT NULL DEFAULT 'none' CHECK (redistribution_permission IN ('none','explicit')), ADD COLUMN permission_note text;
UPDATE stored_files SET storage_mode = 'direct' WHERE storage_mode = 'proxy' AND redistribution_permission = 'none';
ALTER TABLE stored_files ADD CONSTRAINT stored_files_copy_needs_permission CHECK (storage_mode = 'direct' OR redistribution_permission = 'explicit');
ALTER TABLE stored_files ALTER COLUMN storage_mode SET DEFAULT 'direct';
-- Gate 2: identity and compatibility. A file's identity is scoped to source host, model and file name, so same-named files never merge.
ALTER TABLE firmware_files ADD COLUMN source_scope text UNIQUE;
UPDATE firmware_files f SET source_scope = lower(regexp_replace(coalesce(f.provenance->>'source_url',''), '^https?://([^/]+).*$', '\1')) || '|' || r.import_key || '|' || coalesce(s.original_filename,'')
  FROM receivers r, stored_files s WHERE r.id = f.receiver_id AND s.id = f.stored_file_id AND f.source_scope IS NULL;
ALTER TABLE file_compatibility ADD CONSTRAINT compat_confirmed_needs_evidence CHECK (status NOT IN ('confirmed','reported_working') OR length(btrim(evidence)) >= 10);
