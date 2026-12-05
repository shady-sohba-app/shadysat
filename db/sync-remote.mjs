// Sync the hosted DB with the local catalogue: migrations, image paths, firmware review move, search index.
// Usage: REMOTE_URL=... node db/sync-remote.mjs
import pg from 'pg';
import { migrate } from './migrate.mjs';

const remote = new pg.Client({ connectionString: process.env.REMOTE_URL });
const local = new pg.Client({ connectionString: process.env.LOCAL_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' });
await remote.connect(); await local.connect();

console.log('migrations:', await migrate(remote));

const img = await remote.query(`UPDATE receiver_images SET web_path='/img/r/'||id||'.webp'
  WHERE review_state='approved' AND stored_path IS NOT NULL AND web_path IS DISTINCT FROM '/img/r/'||id||'.webp' RETURNING id`);
console.log('image web_path rows:', img.rowCount);
const rp = await remote.query(`UPDATE receivers r SET image_path=ri.web_path FROM receiver_images ri
  WHERE ri.receiver_id=r.id AND ri.review_state='approved' AND ri.web_path IS NOT NULL
  AND r.image_path IS DISTINCT FROM ri.web_path RETURNING r.id`);
console.log('receiver image_path rows:', rp.rowCount);

const rev = await remote.query(`UPDATE firmware_files f SET status='review', updated_at=now() FROM stored_files sf
  WHERE sf.id=f.stored_file_id AND f.status='published'
  AND (sf.original_filename ~* '^(tutoriel|outils)[-_]' OR lower(sf.extension) IN ('pdf','cfg','jpg','png','txt')) RETURNING f.id`);
console.log('firmware moved to review:', rev.rowCount);

// search_documents: replace with the local index
const cols = (await local.query(`SELECT column_name FROM information_schema.columns
  WHERE table_schema='public' AND table_name='search_documents' AND is_generated='NEVER'
  AND (identity_generation IS NULL OR identity_generation <> 'ALWAYS') ORDER BY ordinal_position`)).rows.map((r) => r.column_name);
const rows = (await local.query(`SELECT ${cols.map((c) => `"${c}"`).join(',')} FROM search_documents`)).rows;
await remote.query('BEGIN');
await remote.query('DELETE FROM search_documents');
for (let i = 0; i < rows.length; i += 250) {
  const slice = rows.slice(i, i + 250);
  await remote.query(`INSERT INTO search_documents (${cols.map((c) => `"${c}"`).join(',')})
    SELECT ${cols.map((c) => `"${c}"`).join(',')} FROM json_populate_recordset(NULL::search_documents, $1::json)`, [JSON.stringify(slice)]);
}
await remote.query('COMMIT');
console.log('search_documents copied:', rows.length);

const counts = await remote.query(`SELECT
  (SELECT count(*) FROM receivers WHERE status='published')::int receivers,
  (SELECT count(*) FROM firmware_files WHERE status='published')::int firmware,
  (SELECT count(*) FROM channel_files WHERE status='published')::int channels,
  (SELECT count(*) FROM search_documents)::int docs,
  (SELECT count(*) FROM receivers WHERE image_path IS NOT NULL)::int with_image`);
console.log(JSON.stringify(counts.rows[0]));
await local.end(); await remote.end();
