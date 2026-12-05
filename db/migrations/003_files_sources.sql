CREATE TABLE sources (
  id serial PRIMARY KEY, name text NOT NULL UNIQUE, kind text NOT NULL CHECK (kind IN ('own_library','rss','public_listing','api','manual')),
  base_url text, enabled boolean NOT NULL DEFAULT false, public_display boolean NOT NULL DEFAULT false CHECK (public_display = false),
  min_interval_seconds int NOT NULL DEFAULT 10 CHECK (min_interval_seconds >= 10),
  allow_file_fetch boolean NOT NULL DEFAULT false, config jsonb NOT NULL DEFAULT '{}', notes text,
  last_run_at timestamptz, last_error text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE source_imports (
  id bigserial PRIMARY KEY, source_id int NOT NULL REFERENCES sources(id), started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz, status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','ok','failed','cancelled')),
  items_seen int NOT NULL DEFAULT 0, items_new int NOT NULL DEFAULT 0, error text
);
CREATE TABLE source_leads (
  id bigserial PRIMARY KEY, source_id int NOT NULL REFERENCES sources(id), import_id bigint REFERENCES source_imports(id) ON DELETE SET NULL,
  external_ref text NOT NULL, brand text, model text, board_code text, sw_version text, file_name text, size_bytes bigint, flash_ic text,
  origin_url text NOT NULL, is_external_reference boolean NOT NULL DEFAULT true CHECK (is_external_reference),
  review_state text NOT NULL DEFAULT 'new' CHECK (review_state IN ('new','kept','dismissed')),
  seen_at timestamptz NOT NULL DEFAULT now(), UNIQUE (source_id, external_ref)
);

-- Every stored/registered binary. sha256 only when we actually hold the bytes.
CREATE TABLE stored_files (
  id bigserial PRIMARY KEY, original_filename text NOT NULL, extension text, size_bytes bigint, sha256 char(64) UNIQUE,
  mime_type text, storage_mode text NOT NULL CHECK (storage_mode IN ('local','s3','proxy','direct')),
  storage_key text, origin_url text,
  source_id int REFERENCES sources(id), rights_note text,
  scan_status text NOT NULL DEFAULT 'unscanned' CHECK (scan_status IN ('unscanned','clean','flagged')),
  availability text NOT NULL DEFAULT 'unknown' CHECK (availability IN ('unknown','available','unavailable','broken')),
  last_checked_at timestamptz, created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((storage_mode IN ('local','s3') AND storage_key IS NOT NULL) OR (storage_mode IN ('proxy','direct') AND origin_url IS NOT NULL))
);

-- Common columns for every file kind, then one table per kind (spec names).
CREATE TABLE firmware_files (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), receiver_id bigint REFERENCES receivers(id),
  title_ar text, title_en text NOT NULL, version text NOT NULL, release_date date, target_chipset_id int REFERENCES chipsets(id),
  description_ar text, description_en text, new_features text, fixes text, known_issues text, install_steps_ar text, install_steps_en text, warnings_ar text, warnings_en text,
  category_id int REFERENCES categories(id), status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE channel_files (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), receiver_id bigint REFERENCES receivers(id),
  title_ar text, title_en text NOT NULL, version text, kind text NOT NULL DEFAULT 'recent' CHECK (kind IN ('recent','sorted','by_satellite','by_model','device_specific','backup')),
  updated_on date, channel_count int, satellites_note text, sorting_note text, description_ar text, description_en text, usage_ar text, usage_en text, import_steps_ar text, import_steps_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE boot_files (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), receiver_id bigint REFERENCES receivers(id),
  title_ar text, title_en text NOT NULL, kind text NOT NULL CHECK (kind IN ('bootloader','flash_backup','eeprom','programming')), version text,
  purpose_ar text, purpose_en text, warnings_ar text, warnings_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE dump_files (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), receiver_id bigint REFERENCES receivers(id), hardware_version_id bigint REFERENCES hardware_versions(id),
  title_ar text, title_en text NOT NULL, flash_ic text, version text, purpose_ar text, purpose_en text, warnings_ar text, warnings_en text, extraction_note text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE recovery_files (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), receiver_id bigint REFERENCES receivers(id),
  title_ar text, title_en text NOT NULL, version text, purpose_ar text, purpose_en text, steps_ar text, steps_en text, warnings_ar text, warnings_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE tools (
  id bigserial PRIMARY KEY, stored_file_id bigint REFERENCES stored_files(id), name_ar text, name_en text NOT NULL, version text,
  supported_os text, function_ar text, function_en text, usage_ar text, usage_en text, requirements text, warnings_ar text, warnings_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE tool_receivers (tool_id bigint REFERENCES tools(id) ON DELETE CASCADE, receiver_id bigint REFERENCES receivers(id) ON DELETE CASCADE, PRIMARY KEY (tool_id, receiver_id));

CREATE TYPE file_kind AS ENUM ('firmware','channel','boot','dump','recovery','tool');
CREATE TABLE file_versions (
  id bigserial PRIMARY KEY, kind file_kind NOT NULL, file_id bigint NOT NULL, version text NOT NULL, released_on date,
  changelog text, stored_file_id bigint REFERENCES stored_files(id), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, file_id, version)
);
-- Compatibility is only ever recorded with evidence; never inferred from a similar name.
CREATE TABLE file_compatibility (
  id bigserial PRIMARY KEY, kind file_kind NOT NULL, file_id bigint NOT NULL,
  receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE, hardware_version_id bigint REFERENCES hardware_versions(id),
  status text NOT NULL CHECK (status IN ('confirmed','reported_working','reported_failing','unverified','incompatible')),
  evidence text NOT NULL, confirmed_by bigint REFERENCES users(id), confirmed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, file_id, receiver_id, hardware_version_id)
);
CREATE INDEX file_compat_lookup ON file_compatibility(receiver_id, kind);
CREATE TABLE file_tags (kind file_kind NOT NULL, file_id bigint NOT NULL, tag_id int NOT NULL REFERENCES tags(id), PRIMARY KEY (kind, file_id, tag_id));
