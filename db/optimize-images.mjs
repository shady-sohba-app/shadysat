// Optimize approved receiver images into public/img/r/<id>.webp and point the DB at them.
// Usage: node db/optimize-images.mjs [--remote]
import fs from 'node:fs'; import path from 'node:path';
import pg from 'pg';
import sharp from 'sharp';

const root = process.cwd();
const outDir = path.join(root, 'public/img/r');
fs.mkdirSync(outDir, { recursive: true });
const c = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' });
await c.connect();
const { rows } = await c.query(`SELECT id, receiver_id, stored_path FROM receiver_images
  WHERE review_state='approved' AND stored_path IS NOT NULL ORDER BY id`);
let done = 0, skipped = 0, bytes = 0;
for (const r of rows) {
  const src = path.join(root, 'public', r.stored_path.replace(/^\//, ''));
  const out = path.join(outDir, `${r.id}.webp`);
  const webPath = `/img/r/${r.id}.webp`;
  if (!fs.existsSync(src)) { skipped++; console.log('missing source', r.id, r.stored_path); continue; }
  if (!fs.existsSync(out)) {
    try {
      const buf = await sharp(src).rotate().resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      fs.writeFileSync(out, buf);
      bytes += buf.length;
    } catch (e) { skipped++; console.log('failed', r.id, e.message); continue; }
  }
  await c.query(`UPDATE receiver_images SET web_path=$1 WHERE id=$2`, [webPath, r.id]);
  await c.query(`UPDATE receivers SET image_path=$1 WHERE id=$2`, [webPath, r.receiver_id]);
  done++;
}
const total = fs.readdirSync(outDir).reduce((a, f) => a + fs.statSync(path.join(outDir, f)).size, 0);
console.log(JSON.stringify({ done, skipped, newBytes: bytes, dirBytes: total, files: fs.readdirSync(outDir).length }));
await c.end();
