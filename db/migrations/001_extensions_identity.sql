CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE roles (
  id smallint PRIMARY KEY,
  code text NOT NULL UNIQUE CHECK (code IN ('visitor','user','editor','moderator','admin')),
  name_ar text NOT NULL, name_en text NOT NULL, rank smallint NOT NULL UNIQUE
);
INSERT INTO roles(id,code,name_ar,name_en,rank) VALUES
 (1,'visitor','زائر','Visitor',0),(2,'user','مستخدم مسجل','Registered user',1),
 (3,'editor','محرر','Editor',2),(4,'moderator','مشرف','Moderator',3),(5,'admin','مدير','Administrator',4);

CREATE TABLE users (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  email_lower text GENERATED ALWAYS AS (lower(email)) STORED,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  role_id smallint NOT NULL REFERENCES roles(id) DEFAULT 2,
  locale text NOT NULL DEFAULT 'ar' CHECK (locale IN ('ar','en')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  deleted_at timestamptz
);
CREATE UNIQUE INDEX users_email_uq ON users(email_lower) WHERE deleted_at IS NULL;

CREATE TABLE system_settings (
  key text PRIMARY KEY, value jsonb NOT NULL, updated_by bigint REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY, actor_id bigint REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL, entity_type text, entity_id text, detail jsonb NOT NULL DEFAULT '{}',
  ip inet, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX audit_logs_entity ON audit_logs(entity_type, entity_id);
