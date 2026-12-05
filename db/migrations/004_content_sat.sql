CREATE TABLE satellites (
  id serial PRIMARY KEY, slug text NOT NULL UNIQUE, name_ar text, name_en text NOT NULL, orbital_position numeric(5,1), orbital_dir text CHECK (orbital_dir IN ('E','W')),
  coverage_note text, updated_on date, deleted_at timestamptz
);
CREATE TABLE transponders (
  id bigserial PRIMARY KEY, satellite_id int NOT NULL REFERENCES satellites(id) ON DELETE CASCADE,
  frequency_mhz int NOT NULL, polarization text NOT NULL CHECK (polarization IN ('H','V','L','R')), symbol_rate int NOT NULL, fec text,
  system text CHECK (system IN ('DVB-S','DVB-S2')), updated_on date, source_note text,
  UNIQUE (satellite_id, frequency_mhz, polarization, symbol_rate)
);
CREATE TABLE channels (
  id bigserial PRIMARY KEY, transponder_id bigint NOT NULL REFERENCES transponders(id) ON DELETE CASCADE,
  name_ar text, name_en text, broadcast_type text CHECK (broadcast_type IN ('tv','radio','data')), is_fta boolean, quality text, updated_on date
);
CREATE INDEX channels_name_trgm ON channels USING gin ((coalesce(name_en,'') || ' ' || coalesce(name_ar,'')) gin_trgm_ops);
CREATE TABLE services (
  id bigserial PRIMARY KEY, name_ar text, name_en text NOT NULL, service_type text NOT NULL, supported_note text, compat_method_ar text, compat_method_en text,
  info_ar text, info_en text, availability_state text NOT NULL DEFAULT 'unknown' CHECK (availability_state IN ('unknown','available','limited','unavailable')),
  updated_on date, status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')), deleted_at timestamptz
);
CREATE TABLE tutorials (
  id bigserial PRIMARY KEY, slug text NOT NULL UNIQUE, category_id int REFERENCES categories(id), title_ar text, title_en text NOT NULL, summary_ar text, summary_en text, body_ar text, body_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')), author_id bigint REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE troubleshooting_articles (
  id bigserial PRIMARY KEY, slug text NOT NULL UNIQUE, category_id int REFERENCES categories(id), title_ar text, title_en text NOT NULL,
  problem_ar text, problem_en text, symptoms_ar text, symptoms_en text, causes_ar text, causes_en text, diagnosis_ar text, diagnosis_en text, solution_ar text, solution_en text, warnings_ar text, warnings_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')), author_id bigint REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
-- link tables between knowledge content and devices/files
CREATE TABLE content_receivers (content_type text NOT NULL CHECK (content_type IN ('tutorial','troubleshooting','service')), content_id bigint NOT NULL, receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE, PRIMARY KEY (content_type, content_id, receiver_id));
CREATE TABLE content_files (content_type text NOT NULL CHECK (content_type IN ('tutorial','troubleshooting','service')), content_id bigint NOT NULL, kind file_kind NOT NULL, file_id bigint NOT NULL, PRIMARY KEY (content_type, content_id, kind, file_id));
