-- 014: bilingual device label on search documents
ALTER TABLE search_documents ADD COLUMN IF NOT EXISTS device_ar text;
ALTER TABLE search_documents ADD COLUMN IF NOT EXISTS device_en text;
