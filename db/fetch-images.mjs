// Fetches each queued image once from its recorded source URL into public/receiver-images (gitignored), one request at a time per host.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import pg from 'pg';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' }); await c.connect();
const out = path.join(process.cwd(), 'public', 'receiver-images'); fs.mkdirSync(out, { recursive: true });
const budgetMs = +(process.env.BUDGET_MS || 90000), t0 = Date.now();
const { rows } = await c.query(`SELECT id, receiver_id, source_image_url FROM receiver_images WHERE stored_path IS NULL AND fetch_error IS NULL ORDER BY id`);
const byHost = new Map(); for (const r of rows) { const h = new URL(r.source_image_url).host; (byHost.get(h) || byHost.set(h, []).get(h)).push(r); }
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp' };
let ok = 0, fail = 0;
await Promise.all([...byHost.values()].map(async (list) => { for (const r of list) {
  if (Date.now() - t0 > budgetMs) return;
  try {
    const res = await fetch(r.source_image_url, { headers: { 'user-agent': 'ShadySatBot/1.0 (catalogue image check)' }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    const sniff = buf[0] === 0xff && buf[1] === 0xd8 ? 'image/jpeg' : buf.slice(0, 4).toString('hex') === '89504e47' ? 'image/png' : null; // trust file bytes when the server mislabels
    const ct2 = EXT[ct] ? ct : sniff; if (!ct2) throw new Error('not an image: ' + (ct || 'no content-type')); if (buf.length < 500 || buf.length > 8e6) throw new Error('bad size ' + buf.length);
    const sha = crypto.createHash('sha256').update(buf).digest('hex'); const file = `${r.id}.${EXT[ct2]}`; fs.writeFileSync(path.join(out, file), buf);
    await c.query('UPDATE receiver_images SET stored_path=$2, content_type=$3, size_bytes=$4, sha256=$5 WHERE id=$1', [r.id, '/receiver-images/' + file, ct2, buf.length, sha]); ok++;
  } catch (e) { await c.query('UPDATE receiver_images SET fetch_error=$2 WHERE id=$1', [r.id, String(e.message).slice(0, 200)]); fail++; }
  await new Promise((s) => setTimeout(s, 800));
} }));
const left = await c.query(`SELECT count(*)::int n FROM receiver_images WHERE stored_path IS NULL AND fetch_error IS NULL`);
console.log({ fetched: ok, failed: fail, remaining: left.rows[0].n }); await c.end();
