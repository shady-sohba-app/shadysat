-- Provenance and idempotent import keys for dataset imports, plus the image review queue.
ALTER TABLE manufacturers ADD COLUMN import_key text UNIQUE, ADD COLUMN website text, ADD COLUMN country text, ADD COLUMN provenance jsonb;
ALTER TABLE receivers ADD COLUMN import_key text UNIQUE, ADD COLUMN dataset_type text, ADD COLUMN specs jsonb NOT NULL DEFAULT '{}', ADD COLUMN provenance jsonb;
ALTER TABLE firmware_files ADD COLUMN import_key text UNIQUE, ADD COLUMN provenance jsonb;
ALTER TABLE stored_files ADD COLUMN provenance jsonb;
CREATE TABLE receiver_images (
  id bigserial PRIMARY KEY, receiver_id bigint NOT NULL REFERENCES receivers(id) ON DELETE CASCADE,
  source_image_url text NOT NULL, alt_en text, alt_ar text, license text NOT NULL DEFAULT 'unknown',
  review_state text NOT NULL DEFAULT 'review' CHECK (review_state IN ('review','approved','rejected')),
  stored_path text,            -- filled only after approval, when a local copy is made
  provenance jsonb NOT NULL, reviewed_by bigint REFERENCES users(id), reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (receiver_id, source_image_url),
  CHECK (review_state <> 'approved' OR stored_path IS NOT NULL OR license <> 'unknown')
);
CREATE INDEX receiver_images_state ON receiver_images(review_state);
