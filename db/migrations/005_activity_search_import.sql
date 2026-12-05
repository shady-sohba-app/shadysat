CREATE TABLE download_records (
  id bigserial PRIMARY KEY, stored_file_id bigint NOT NULL REFERENCES stored_files(id), user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  status text NOT NULL CHECK (status IN ('preparing','connecting','started','completed','failed','unavailable')),
  http_status int, bytes_sent bigint NOT NULL DEFAULT 0, range_start bigint, ip_hash text, user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz
);
CREATE INDEX download_records_file ON download_records(stored_file_id, created_at DESC);
CREATE TABLE download_logs (
  id bigserial PRIMARY KEY, download_id bigint REFERENCES download_records(id) ON DELETE CASCADE, stored_file_id bigint REFERENCES stored_files(id),
  level text NOT NULL CHECK (level IN ('info','warn','error')), message text NOT NULL, detail jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE search_logs (
  id bigserial PRIMARY KEY, user_id bigint REFERENCES users(id) ON DELETE SET NULL, visitor_id text, query text NOT NULL, normalized_query text NOT NULL,
  result_count int NOT NULL, filters jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX search_logs_norm ON search_logs(normalized_query, created_at DESC);
CREATE TABLE favorites (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE, entity_type text NOT NULL, entity_id bigint NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entity_type, entity_id)
);
CREATE TABLE reports (
  id bigserial PRIMARY KEY, user_id bigint REFERENCES users(id) ON DELETE SET NULL, entity_type text NOT NULL, entity_id bigint NOT NULL,
  reason text NOT NULL CHECK (reason IN ('broken_link','wrong_compatibility','wrong_info','bad_file','other')), message text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')), handled_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notifications (
  id bigserial PRIMARY KEY, user_id bigint REFERENCES users(id) ON DELETE CASCADE, kind text NOT NULL, entity_type text, entity_id bigint,
  title_ar text, title_en text, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);

-- Search: one denormalized document per searchable thing, rebuilt by code (phase 2).
CREATE TABLE search_aliases (
  id serial PRIMARY KEY, term text NOT NULL, alias text NOT NULL, UNIQUE (term, alias)
);
CREATE TABLE search_documents (
  entity_type text NOT NULL, entity_id bigint NOT NULL, title_ar text, title_en text, body text NOT NULL DEFAULT '',
  doc_kind text NOT NULL, version text, size_bytes bigint, published_at timestamptz, compat_status text, downloadable boolean NOT NULL DEFAULT false,
  manufacturer_id int, chipset_id int, receiver_id bigint,
  tsv tsvector, search_text text NOT NULL DEFAULT '', PRIMARY KEY (entity_type, entity_id)
);
CREATE INDEX search_documents_tsv ON search_documents USING gin (tsv);
CREATE INDEX search_documents_trgm ON search_documents USING gin (search_text gin_trgm_ops);

-- Bulk import from the user's own library: batch -> items -> review queue.
CREATE TABLE import_batches (
  id bigserial PRIMARY KEY, created_by bigint REFERENCES users(id), source_id int REFERENCES sources(id), note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE import_items (
  id bigserial PRIMARY KEY, batch_id bigint NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
  stored_file_id bigint REFERENCES stored_files(id), original_filename text NOT NULL, size_bytes bigint, sha256 char(64),
  guessed jsonb NOT NULL DEFAULT '{}',   -- what was extracted from name/content, with its basis
  duplicate_of bigint REFERENCES stored_files(id),
  proposed_kind text, proposed_receiver_id bigint REFERENCES receivers(id),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','confirmed','rejected','duplicate','published')),
  reviewed_by bigint REFERENCES users(id), reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX import_items_state ON import_items(batch_id, state);
