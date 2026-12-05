ALTER TABLE search_documents
  ADD COLUMN title_norm text NOT NULL DEFAULT '',
  ADD COLUMN ext text,
  ADD COLUMN device_type text,
  ADD COLUMN slug text,
  ADD COLUMN summary text NOT NULL DEFAULT '',
  ADD COLUMN stored_file_id bigint,
  ADD COLUMN indexed_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX search_documents_kind ON search_documents(doc_kind);
CREATE INDEX search_documents_pub ON search_documents(published_at DESC);
CREATE INDEX search_documents_title_trgm ON search_documents USING gin (title_norm gin_trgm_ops);
CREATE INDEX search_aliases_term ON search_aliases(term);
CREATE INDEX search_aliases_alias ON search_aliases(alias);
