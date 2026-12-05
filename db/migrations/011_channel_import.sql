ALTER TABLE channel_files ADD COLUMN import_key text UNIQUE, ADD COLUMN source_scope text UNIQUE, ADD COLUMN provenance jsonb;
