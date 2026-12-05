ALTER TABLE receiver_images ADD COLUMN fetch_error text, ADD COLUMN content_type text, ADD COLUMN size_bytes int, ADD COLUMN sha256 char(64);
