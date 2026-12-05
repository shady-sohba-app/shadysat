// Copy every public table from the local dev DB into a remote Postgres (e.g. Neon).
// Usage: LOCAL_URL=... REMOTE_URL=... node db/copy-to-remote.mjs
import pg from 'pg';

const local = new pg.Client({ connectionString: process.env.LOCAL_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' });
const remote = new pg.Client({ connectionString: process.env.REMOTE_URL });
await local.connect(); await remote.connect();

const tables = (await local.query(`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`)).rows.map(r => r.tablename);

// FK dependency order
const fks = (await local.query(`
  SELECT c.conrelid::regclass::text AS child, c.confrelid::regclass::text AS parent
  FROM pg_constraint c WHERE c.contype='f' AND c.connamespace='public'::regnamespace`)).rows;
const deps = new Map(tables.map(t => [t, new Set()]));
for (const { child, parent } of fks) { if (deps.has(child) && deps.has(parent) && child !== parent) deps.get(child).add(parent); }
const ordered = []; const done = new Set();
while (ordered.length < tables.length) {
  let progressed = false;
  for (const t of tables) {
    if (done.has(t)) continue;
    if ([...deps.get(t)].every(p => done.has(p))) { ordered.push(t); done.add(t); progressed = true; }
  }
  if (!progressed) { for (const t of tables) if (!done.has(t)) { ordered.push(t); done.add(t); } }
}

const skippedCols = async (t) => (await local.query(`
  SELECT column_name FROM information_schema.columns
  WHERE table_schema='public' AND table_name=$1
    AND (is_generated <> 'NEVER' OR identity_generation = 'ALWAYS')`, [t])).rows.map(r => r.column_name);

let grand = 0;
await remote.query('BEGIN');
for (const t of ordered) {
  await remote.query('SAVEPOINT t');
  const cols = (await local.query(`
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_schema='public' AND table_name=$1 AND is_generated='NEVER' AND (identity_generation IS NULL OR identity_generation <> 'ALWAYS')
    ORDER BY ordinal_position`, [t])).rows;
  const colNames = cols.map(c => c.column_name);
  if (!colNames.length) continue;
  const rows = (await local.query(`SELECT ${colNames.map(c => `"${c}"`).join(',')} FROM "${t}"`)).rows;
  if (!rows.length) { console.log(`${t}: 0 rows (skip)`); continue; }
  const CHUNK = 250;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    try {
      await remote.query(
        `INSERT INTO "${t}" (${colNames.map(c => `"${c}"`).join(',')})
         SELECT ${colNames.map(c => `"${c}"`).join(',')} FROM json_populate_recordset(NULL::"${t}", $1::json)`,
        [JSON.stringify(slice)]);
    } catch (e) { await remote.query('ROLLBACK TO SAVEPOINT t'); console.error(`FAILED ${t}: ${e.message}`); break; }
  }
  grand += rows.length;
  await remote.query('RELEASE SAVEPOINT t');
  console.log(`${t}: ${rows.length} rows`);
}
// reset sequences for serial/identity-by-default columns
for (const t of ordered) {
  const seqs = (await local.query(`
    SELECT a.attname AS col, pg_get_serial_sequence('public.'||$1, a.attname) AS seq
    FROM pg_attribute a WHERE a.attrelid = ('public.'||$1)::regclass AND a.attnum > 0 AND NOT a.attisdropped`, [t])).rows.filter(r => r.seq);
  for (const { col, seq } of seqs) {
    const seqName = seq.replace(/^public\./, '');
    await remote.query(`SELECT setval($1, COALESCE((SELECT MAX("${col}") FROM "${t}"), 1))`, [seqName]).catch(() => {});
  }
}
await remote.query('COMMIT');
console.log('TOTAL', grand);
await local.end(); await remote.end();
