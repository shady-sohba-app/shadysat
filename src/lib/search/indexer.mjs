import { normalize, squash } from './normalize.mjs';
// A version that is really a file name is not a version. Such a row is titled by its device instead.
const filenameLike = (v, fname) => !!v && (/\.[a-z0-9]{2,5}$/i.test(v) || v === fname || /^(tutoriel|outils)[-_]/i.test(v));
const fwTitle = (version, fname, device) => (filenameLike(version, fname) ? (device || fname || version) : version);
const J = (...a) => a.filter((x) => x != null && x !== '').join(' ');
const PRI = `CASE fc.status WHEN 'confirmed' THEN 1 WHEN 'reported_working' THEN 2 WHEN 'unverified' THEN 3 WHEN 'reported_failing' THEN 4 ELSE 5 END`;
const compat = (k) => `(SELECT fc.status FROM file_compatibility fc WHERE fc.kind='${k}' AND fc.file_id=t.id ORDER BY ${PRI} LIMIT 1)`;
const recv = `LEFT JOIN receivers r ON r.id=t.receiver_id LEFT JOIN manufacturers m ON m.id=r.manufacturer_id LEFT JOIN chipsets c ON c.id=r.chipset_id`;
const recvCols = `r.manufacturer_id, r.chipset_id, r.id AS rid, r.device_type, r.slug AS rslug,
  concat_ws(' ', r.commercial_name_ar, r.commercial_name_en, m.name_ar, m.name_en, c.name,
   (SELECT string_agg(model_code,' ') FROM receiver_models rm WHERE rm.receiver_id=r.id AND rm.deleted_at IS NULL),
   (SELECT string_agg(concat_ws(' ',hw_version,board_code,flash_ic),' ') FROM hardware_versions h WHERE h.receiver_id=r.id AND h.deleted_at IS NULL)) AS dev_text`;
const sfCols = `sf.id AS sfid, sf.size_bytes, sf.extension AS ext, sf.original_filename, (sf.availability='available') AS dl`;
const sfJoin = `LEFT JOIN stored_files sf ON sf.id=t.stored_file_id`;
const FILES = [
  { kind: 'firmware', table: 'firmware_files', ck: 'firmware', date: "to_char(t.release_date,'YYYY-MM-DD')", ver: 't.version', tAr: 't.title_ar', tEn: 't.title_en', titleIsVersion: true, body: ['t.description_ar', 't.description_en', 't.new_features', 't.fixes', 't.known_issues'] },
  { kind: 'channelfile', table: 'channel_files', ck: 'channel', date: "to_char(t.updated_on,'YYYY-MM-DD')", ver: 't.version', tAr: 't.title_ar', tEn: 't.title_en', body: ['t.description_ar', 't.description_en', 't.satellites_note', 't.usage_ar', 't.usage_en', 't.kind'] },
  { kind: 'boot', table: 'boot_files', ck: 'boot', date: 'NULL::text', ver: 't.version', tAr: 't.title_ar', tEn: 't.title_en', body: ['t.purpose_ar', 't.purpose_en', 't.kind'] },
  { kind: 'dump', table: 'dump_files', ck: 'dump', date: 'NULL::text', ver: 't.version', tAr: 't.title_ar', tEn: 't.title_en', body: ['t.purpose_ar', 't.purpose_en', 't.flash_ic', 't.extraction_note'] },
  { kind: 'recovery', table: 'recovery_files', ck: 'recovery', date: 'NULL::text', ver: 't.version', tAr: 't.title_ar', tEn: 't.title_en', body: ['t.purpose_ar', 't.purpose_en', 't.steps_ar', 't.steps_en'] },
];
function doc(o) {
  const titles = J(o.title_ar, o.title_en);
  const tn = normalize(titles);
  const text = normalize(J(titles, o.version, o.summary, o.body, o.dev, o.fname, o.extra));
  return { ...o, title_norm: tn, tar: normalize(o.title_ar), ten: normalize(o.title_en), search_text: `${text} ${squash(titles)} ${squash(J(o.dev?.slice(0, 120)))}`.trim(), summary: (o.summary || '').slice(0, 280) };
}
export async function reindexAll(db) {
  const docs = [];
  for (const f of FILES) {
    const { rows } = await db.query(`SELECT t.id, ${f.tAr} AS title_ar, ${f.tEn} AS title_en, ${f.ver} AS version, ${f.date} AS pub, concat_ws(' ', ${f.body.join(',')}) AS body, ${recvCols}, ${sfCols}, ${compat(f.ck)} AS compat,
        r.commercial_name_ar AS dev_ar, r.commercial_name_en AS dev_en
      FROM ${f.table} t ${recv} ${sfJoin} WHERE t.status='published' AND t.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: f.kind, id: r.id, kind: f.kind,
      title_ar: f.titleIsVersion ? fwTitle(r.version, r.original_filename, r.dev_ar || r.dev_en) : r.title_ar,
      title_en: f.titleIsVersion ? fwTitle(r.version, r.original_filename, r.dev_en || r.dev_ar) : r.title_en,
      version: f.titleIsVersion && !filenameLike(r.version, r.original_filename) ? r.version : null,
      pub: r.pub, size: r.size_bytes, ext: r.ext, fname: r.original_filename,
      body: r.body, summary: r.body, dev: r.dev_text, compat: r.compat, dl: !!r.dl, mfr: r.manufacturer_id, chip: r.chipset_id, rid: r.rid, dtype: r.device_type, slug: null, sfid: r.sfid, devAr: r.dev_ar, devEn: r.dev_en }));
  }
  { // tools
    const { rows } = await db.query(`SELECT t.id, t.name_ar AS title_ar, t.name_en AS title_en, t.version, t.created_at AS pub, concat_ws(' ',t.function_ar,t.function_en,t.supported_os,t.usage_en,t.usage_ar) AS body,
      (SELECT string_agg(concat_ws(' ',r.commercial_name_ar,r.commercial_name_en),' ') FROM tool_receivers tr JOIN receivers r ON r.id=tr.receiver_id WHERE tr.tool_id=t.id) AS dev_text, ${sfCols}, ${compat('tool')} AS compat
      FROM tools t ${sfJoin} WHERE t.status='published' AND t.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: 'tool', id: r.id, kind: 'tool', title_ar: r.title_ar, title_en: r.title_en, version: r.version, pub: r.pub, size: r.size_bytes, ext: r.ext, fname: r.original_filename, body: r.body, summary: r.body, dev: r.dev_text, compat: r.compat, dl: !!r.dl, sfid: r.sfid }));
  }
  { // receivers
    const { rows } = await db.query(`SELECT r.id, r.slug, r.commercial_name_ar AS title_ar, r.commercial_name_en AS title_en, NULL::text AS pub, r.image_path, r.manufacturer_id, r.chipset_id, r.device_type,
      concat_ws(' ', r.description_ar, r.description_en, r.memory_info) AS body,
      concat_ws(' ', m.name_ar, m.name_en, c.name,
       (SELECT string_agg(model_code,' ') FROM receiver_models rm WHERE rm.receiver_id=r.id AND rm.deleted_at IS NULL),
       (SELECT string_agg(concat_ws(' ',hw_version,board_code,flash_ic),' ') FROM hardware_versions h WHERE h.receiver_id=r.id AND h.deleted_at IS NULL)) AS dev_text
      FROM receivers r JOIN manufacturers m ON m.id=r.manufacturer_id LEFT JOIN chipsets c ON c.id=r.chipset_id WHERE r.status='published' AND r.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: 'receiver', id: r.id, kind: 'receiver', title_ar: r.title_ar, title_en: r.title_en, pub: null, body: r.body, summary: r.body, dev: r.dev_text, mfr: r.manufacturer_id, chip: r.chipset_id, rid: r.id, dtype: r.device_type, slug: r.slug, dl: false, img: r.image_path }));
  }
  for (const [kind, table, cols] of [['tutorial', 'tutorials', ['summary_ar', 'summary_en', 'body_ar', 'body_en']], ['troubleshooting', 'troubleshooting_articles', ['problem_ar', 'problem_en', 'symptoms_ar', 'symptoms_en', 'causes_ar', 'causes_en', 'solution_ar', 'solution_en']]]) {
    const { rows } = await db.query(`SELECT t.id, t.slug, t.title_ar, t.title_en, t.created_at AS pub, concat_ws(' ', ${cols.map((c) => 't.' + c).join(',')}) AS body,
      (SELECT string_agg(concat_ws(' ',r.commercial_name_ar,r.commercial_name_en),' ') FROM content_receivers cr JOIN receivers r ON r.id=cr.receiver_id WHERE cr.content_type='${kind}' AND cr.content_id=t.id) AS dev_text
      FROM ${table} t WHERE t.status='published' AND t.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: kind, id: r.id, kind, title_ar: r.title_ar, title_en: r.title_en, pub: r.pub, body: r.body, summary: r.body, dev: r.dev_text, slug: r.slug, dl: false }));
  }
  { const { rows } = await db.query(`SELECT s.id, s.name_ar AS title_ar, s.name_en AS title_en, s.updated_on AS pub, concat_ws(' ', s.service_type, s.info_ar, s.info_en, s.supported_note) AS body FROM services s WHERE s.status='published' AND s.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: 'service', id: r.id, kind: 'service', title_ar: r.title_ar, title_en: r.title_en, pub: r.pub, body: r.body, summary: r.body, dl: false })); }
  { const { rows } = await db.query(`SELECT s.id, s.slug, s.name_ar, s.name_en, s.orbital_position, s.orbital_dir, s.updated_on FROM satellites s WHERE s.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: 'satellite', id: r.id, kind: 'satellite', title_ar: r.name_ar, title_en: r.name_en, pub: r.updated_on, extra: `${r.orbital_position}${r.orbital_dir || ''}`, slug: r.slug, dl: false })); }
  { const { rows } = await db.query(`SELECT c.id, c.name_ar, c.name_en, s.name_en AS sat, s.name_ar AS sat_ar, t.frequency_mhz, t.polarization, t.symbol_rate, c.updated_on FROM channels c JOIN transponders t ON t.id=c.transponder_id JOIN satellites s ON s.id=t.satellite_id WHERE s.deleted_at IS NULL`);
    for (const r of rows) docs.push(doc({ type: 'tvchannel', id: r.id, kind: 'tvchannel', title_ar: r.name_ar, title_en: r.name_en, pub: r.updated_on, extra: `${r.sat} ${r.sat_ar || ''} ${r.frequency_mhz} ${r.polarization} ${r.symbol_rate}`, dl: false })); }
  await db.query('BEGIN');
  try {
    await db.query('DELETE FROM search_documents');
    for (const d of docs) await db.query(`INSERT INTO search_documents(entity_type, entity_id, title_ar, title_en, title_norm, title_ar_norm, title_en_norm, body, search_text, summary, doc_kind, version, size_bytes, ext, published_at, compat_status, downloadable, manufacturer_id, chipset_id, receiver_id, device_type, slug, stored_file_id, image_path, file_name, device_ar, device_en)
      VALUES($1,$2,$3,$4,$5,$21,$22,'',$6,$7,$8,$9,$10,$11,$12::date,$13,$14,$15,$16,$17,$18,$19,$20,$23,$24,$25,$26)`,
      [d.type, d.id, d.title_ar ?? null, d.title_en ?? null, d.title_norm, d.search_text, d.summary, d.kind, d.version ?? null, d.size ?? null, d.ext ?? null, d.pub ?? null, d.compat ?? null, !!d.dl, d.mfr ?? null, d.chip ?? null, d.rid ?? null, d.dtype ?? null, d.slug ?? null, d.sfid ?? null, d.tar, d.ten, d.img ?? null, d.fname ?? null, d.devAr ?? null, d.devEn ?? null]);
    await db.query('COMMIT');
  } catch (e) { await db.query('ROLLBACK'); throw e; }
  return docs.length;
}
