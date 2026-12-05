// Usage: node db/import-dataset.mjs <dir> [--dry]. Idempotent. Everything lands as status 'review'. Nothing is published,
// no image or firmware bytes are fetched. Firmware is registered for DIRECT delivery (origin file, no copy kept); we never copy or proxy without explicit recorded permission.
import fs from 'node:fs'; import path from 'node:path'; import pg from 'pg';
const dir = process.argv[2]; const dry = process.argv.includes('--dry');
const find = (n) => { const f = fs.readdirSync(dir).find((x) => x.startsWith(n + '-') || x === n + '.json'); return f ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) : []; };
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const c = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat' }); await c.connect();
const host = (u) => { try { return new URL(u).host.toLowerCase(); } catch { return ''; } };
const stats = {}; const bump = (k, n = 1) => (stats[k] = (stats[k] || 0) + n);
const need = (r, ks, what) => { for (const k of ks) if (r[k] == null || r[k] === '') throw new Error(`${what} ${r.key || ''} missing ${k}`); if (!r.provenance?.source_url) throw new Error(`${what} ${r.key} missing provenance.source_url`); };
await c.query('BEGIN');
try {
  const mf = new Map();
  for (const r of find('manufacturers')) { need(r, ['key', 'name_en'], 'manufacturer');
    const q = await c.query(`INSERT INTO manufacturers (slug, import_key, name_en, name_ar, website, country, provenance) VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (import_key) DO UPDATE SET name_en=EXCLUDED.name_en, name_ar=EXCLUDED.name_ar, website=EXCLUDED.website, country=EXCLUDED.country, provenance=EXCLUDED.provenance
      RETURNING id, (xmax = 0) AS ins`, [slug(r.key), r.key, r.name_en, r.name_ar || null, r.website || null, r.country || null, r.provenance]);
    mf.set(r.key, q.rows[0].id); bump(q.rows[0].ins ? 'manufacturers_new' : 'manufacturers_updated'); }
  const rc = new Map();
  for (const r of find('models')) { need(r, ['key', 'manufacturer_key', 'name_en'], 'model'); if (!mf.has(r.manufacturer_key)) throw new Error('model ' + r.key + ' unknown manufacturer');
    const q = await c.query(`INSERT INTO receivers (manufacturer_id, slug, import_key, commercial_name_en, commercial_name_ar, dataset_type, specs, provenance, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'review')
      ON CONFLICT (import_key) DO UPDATE SET commercial_name_en=EXCLUDED.commercial_name_en, dataset_type=EXCLUDED.dataset_type, specs=EXCLUDED.specs, provenance=EXCLUDED.provenance
      RETURNING id, (xmax = 0) AS ins`, [mf.get(r.manufacturer_key), slug(r.key), r.key, r.name_en, r.name_ar || null, r.type || null, r.specs || {}, r.provenance]);
    rc.set(r.key, q.rows[0].id); bump(q.rows[0].ins ? 'models_new' : 'models_updated'); }
  for (const r of find('hardware_versions')) { need(r, ['key', 'model_key', 'label'], 'hw'); if (!rc.has(r.model_key)) throw new Error('hw unknown model ' + r.model_key);
    const q = await c.query(`INSERT INTO hardware_versions (receiver_id, hw_version, board_code, notes_en) VALUES ($1,$2,'',$3) ON CONFLICT (receiver_id, hw_version, board_code) DO NOTHING RETURNING id`, [rc.get(r.model_key), r.label, r.notes || null]); bump('hardware_versions_new', q.rowCount); }
  for (const r of find('images')) { need(r, ['model_key', 'image_url'], 'image'); if (!rc.has(r.model_key)) throw new Error('image unknown model ' + r.model_key);
    const q = await c.query(`INSERT INTO receiver_images (receiver_id, source_image_url, alt_en, license, provenance) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (receiver_id, source_image_url) DO NOTHING RETURNING id`,
      [rc.get(r.model_key), r.image_url, r.alt_en || null, r.license || 'unknown', r.provenance]); bump(q.rowCount ? 'images_new_in_review' : 'images_existing'); }
  const seenFw = new Set();
  for (const r0 of find('firmware')) { const r = { ...r0 }; if (seenFw.has(r.key)) r.key = r.key + '--' + slug(r.file_name); seenFw.add(r0.key); need(r, ['key', 'model_key', 'version', 'file_name', 'download_url'], 'firmware'); if (!rc.has(r.model_key)) throw new Error('firmware unknown model ' + r.model_key);
    const scope = host(r.provenance.source_url) + '|' + r.model_key + '|' + r.file_name;
    const ex = await c.query('SELECT id FROM firmware_files WHERE import_key=$1 OR source_scope=$2', [r.key, scope]); if (ex.rowCount) { bump('firmware_existing'); continue; }
    const ok = r.provenance.redistribution_ok === true;
    const ext = (r.file_name.match(/\.([A-Za-z0-9]{1,8})$/) || [])[1]?.toLowerCase() || null;
    // redistribution_ok true: register for platform-proxied delivery. Otherwise metadata only, no file row.
    let sf = null;
    if (ok) { const s = await c.query(`INSERT INTO stored_files (original_filename, extension, size_bytes, storage_mode, origin_url, rights_note, availability, provenance)
      VALUES ($1,$2,$3,'direct',$4,$5,'unknown',$6) RETURNING id`, [r.file_name, ext, r.size_bytes || null, r.download_url, 'Publicly offered at source (provenance only, not a licence to re-serve): ' + r.provenance.source_url, r.provenance]); sf = s.rows[0].id; bump('firmware_registered_direct_no_copy'); }
    else bump('firmware_metadata_only');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.release_date || '') ? r.release_date : null;
    await c.query(`INSERT INTO firmware_files (stored_file_id, receiver_id, title_en, version, release_date, import_key, source_scope, provenance, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'review')`,
      [sf, rc.get(r.model_key), `${r.version} (${r.file_name})`, r.version, date, r.key, scope, r.provenance]); bump('firmware_new_in_review'); }
  for (const r of find('channel_files')) { need(r, ['key', 'title_en', 'file_name', 'download_url'], 'channel file');
    if (r.model_key && !rc.has(r.model_key)) throw new Error('channel file unknown model ' + r.model_key);
    const scope = host(r.provenance.source_url) + '|' + (r.model_key || r.satellite || '') + '|' + r.file_name;
    const ex = await c.query('SELECT id FROM channel_files WHERE import_key=$1 OR source_scope=$2', [r.key, scope]); if (ex.rowCount) { bump('channel_files_existing'); continue; }
    const ext = (r.file_name.match(/\.([A-Za-z0-9]{1,8})$/) || [])[1]?.toLowerCase() || null;
    const s = await c.query(`INSERT INTO stored_files (original_filename, extension, size_bytes, storage_mode, origin_url, rights_note, availability, provenance)
      VALUES ($1,$2,$3,'direct',$4,$5,'unknown',$6) RETURNING id`, [r.file_name, ext, r.size_bytes || null, r.download_url, 'Publicly offered at source (provenance only, not a licence to re-serve): ' + r.provenance.source_url, r.provenance]);
    await c.query(`INSERT INTO channel_files (stored_file_id, receiver_id, title_en, title_ar, kind, updated_on, satellites_note, import_key, source_scope, provenance, status) VALUES ($1,$2,$3,$4,'device_specific',$5,$6,$7,$8,$9,'review')`,
      [s.rows[0].id, r.model_key ? rc.get(r.model_key) : null, r.title_en, r.title_ar || null, /^\d{4}-\d{2}-\d{2}$/.test(r.updated_date || '') ? r.updated_date : null, r.satellite || null, r.key, scope, r.provenance]);
    bump('channel_files_registered_direct_no_copy'); bump('channel_files_new_in_review'); }
  if (dry) { await c.query('ROLLBACK'); console.log('DRY RUN rolled back'); } else await c.query('COMMIT');
} catch (e) { await c.query('ROLLBACK'); console.error('IMPORT FAILED, nothing written:', e.message); process.exit(1); }
console.log(stats); await c.end();
