-- 013: display metadata on search documents + optimized image paths
ALTER TABLE receiver_images ADD COLUMN IF NOT EXISTS web_path text;

ALTER TABLE search_documents ADD COLUMN IF NOT EXISTS image_path text;
ALTER TABLE search_documents ADD COLUMN IF NOT EXISTS file_name text;
ALTER TABLE search_documents ADD COLUMN IF NOT EXISTS device_name text;

-- published_at becomes a real calendar date: no timezone can shift a release day
ALTER TABLE search_documents ALTER COLUMN published_at TYPE date USING (published_at AT TIME ZONE 'Africa/Cairo')::date;
