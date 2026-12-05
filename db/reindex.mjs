import pg from 'pg';
import { reindexAll } from '../src/lib/search/indexer.mjs';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
console.log('docs', await reindexAll(c));
const a = await c.query("select count(*)::int n from firmware_files where status='published' and deleted_at is null");
const b = await c.query("select count(*)::int n from channel_files where status='published' and deleted_at is null");
const d = await c.query("select doc_kind, count(*)::int n from search_documents group by 1");
console.log('published firmware', a.rows[0].n, 'channel files', b.rows[0].n, JSON.stringify(d.rows));
await c.end();
