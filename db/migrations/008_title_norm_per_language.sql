ALTER TABLE search_documents ADD COLUMN title_ar_norm text NOT NULL DEFAULT '', ADD COLUMN title_en_norm text NOT NULL DEFAULT '';
CREATE INDEX search_documents_title_en_trgm ON search_documents USING gin (title_en_norm gin_trgm_ops);
CREATE INDEX search_documents_title_ar_trgm ON search_documents USING gin (title_ar_norm gin_trgm_ops);
