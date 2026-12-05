# SHADY SAT (شادي سات)

Arabic-first (RTL) with English (LTR) mirror: a satellite receiver and technician platform. Next.js 15, React 19, TypeScript, PostgreSQL.

## Run locally
    npm install
    node db/dev-pg.mjs      # embedded PostgreSQL on :5433 (keep it running)
    node db/migrate.mjs     # applies db/migrations, safe to re-run
    node db/verify.mjs      # checks tables and constraints
    DATABASE_URL=postgres://shadysat:shadysat@localhost:5433/shadysat npx next dev

Use any PostgreSQL 14+ with `pg_trgm` and `unaccent` by setting `DATABASE_URL` instead of the embedded one.

## Tests
    node db/test-search.mjs   # search engine, throwaway DB, test-only fixtures

## Status
Done: database schema, AR/EN home, instant search. Next: device and file pages, download manager, admin, bulk import.
The database starts empty on purpose. Fixtures are for tests only and are never loaded into the real database.
Dataset import format: docs/import-spec.md
