CREATE TABLE categories (
  id serial PRIMARY KEY, scope text NOT NULL CHECK (scope IN ('file','channel','boot','tutorial','troubleshooting','tool','service')),
  slug text NOT NULL, name_ar text NOT NULL, name_en text NOT NULL, parent_id int REFERENCES categories(id),
  sort_order int NOT NULL DEFAULT 0, UNIQUE (scope, slug)
);
CREATE TABLE tags (id serial PRIMARY KEY, slug text NOT NULL UNIQUE, name_ar text, name_en text, CHECK (name_ar IS NOT NULL OR name_en IS NOT NULL));

CREATE TABLE manufacturers (
  id serial PRIMARY KEY, slug text NOT NULL UNIQUE, name_ar text, name_en text NOT NULL,
  website_note text, created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE chipsets (
  id serial PRIMARY KEY, slug text NOT NULL UNIQUE, name text NOT NULL, vendor text, description_ar text, description_en text,
  deleted_at timestamptz
);
CREATE TABLE receivers (
  id bigserial PRIMARY KEY, manufacturer_id int NOT NULL REFERENCES manufacturers(id),
  slug text NOT NULL UNIQUE, commercial_name_ar text, commercial_name_en text NOT NULL,
  device_type text NOT NULL DEFAULT 'receiver' CHECK (device_type IN ('receiver','screen','dvr','router','other')),
  chipset_id int REFERENCES chipsets(id), memory_info text,
  description_ar text, description_en text, image_path text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','hidden')),
  created_by bigint REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX receivers_mfr ON receivers(manufacturer_id);
CREATE INDEX receivers_chipset ON receivers(chipset_id);
CREATE INDEX receivers_status ON receivers(status) WHERE deleted_at IS NULL;
CREATE TABLE receiver_models (
  id bigserial PRIMARY KEY, receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE,
  model_code text NOT NULL, notes_ar text, notes_en text, deleted_at timestamptz,
  UNIQUE (receiver_id, model_code)
);
CREATE TABLE hardware_versions (
  id bigserial PRIMARY KEY, receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE,
  hw_version text NOT NULL, board_code text, flash_ic text, notes_ar text, notes_en text, deleted_at timestamptz,
  UNIQUE (receiver_id, hw_version, board_code)
);
CREATE TABLE receiver_similar (
  receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE,
  similar_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE,
  relation text NOT NULL DEFAULT 'similar' CHECK (relation IN ('similar','rebrand','same_board')),
  note text, PRIMARY KEY (receiver_id, similar_id), CHECK (receiver_id <> similar_id)
);
