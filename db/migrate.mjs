import fs from 'fs'; import path from 'path'; import pg from 'pg';
export async function migrate(client, dir = new URL('./migrations', import.meta.url).pathname) {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map(r => r.name));
  const applied = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await client.query('BEGIN');
    try { await client.query(fs.readFileSync(path.join(dir, f), 'utf8')); await client.query('INSERT INTO schema_migrations(name) VALUES($1)', [f]); await client.query('COMMIT'); applied.push(f); }
    catch (e) { await client.query('ROLLBACK'); throw new Error(`${f}: ${e.message}`); }
  }
  return applied;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' });
  await c.connect(); console.log('applied:', await migrate(c)); await c.end();
}
