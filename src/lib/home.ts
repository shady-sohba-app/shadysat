import { pool } from './db';
export type HomeData = {
  devices: number; files: number; downloads: number; pending: number;
  featured: { id: number; slug: string; name: string; manufacturer: string; chipset: string | null; image_path: string | null } | null;
  latest: { id: number; version: string | null; device: string | null; manufacturer: string | null; date: string | null; size_bytes: number | string | null }[];
};
export async function getHomeData(locale: 'ar' | 'en'): Promise<HomeData> {
  const { rows: [r] } = await pool.query(`
    SELECT
     (SELECT count(*) FROM receivers WHERE deleted_at IS NULL AND status='published')::int AS devices,
     ((SELECT count(*) FROM firmware_files WHERE deleted_at IS NULL AND status='published')
      +(SELECT count(*) FROM channel_files WHERE deleted_at IS NULL AND status='published')
      +(SELECT count(*) FROM boot_files WHERE deleted_at IS NULL AND status='published')
      +(SELECT count(*) FROM dump_files WHERE deleted_at IS NULL AND status='published')
      +(SELECT count(*) FROM recovery_files WHERE deleted_at IS NULL AND status='published')
      +(SELECT count(*) FROM tools WHERE deleted_at IS NULL AND status='published'))::int AS files,
     (SELECT count(*) FROM download_records WHERE status IN ('started','completed'))::int AS downloads,
     ((SELECT count(*) FROM firmware_files WHERE deleted_at IS NULL AND status='review')
      +(SELECT count(*) FROM channel_files WHERE deleted_at IS NULL AND status='review')
      +(SELECT count(*) FROM boot_files WHERE deleted_at IS NULL AND status='review')
      +(SELECT count(*) FROM dump_files WHERE deleted_at IS NULL AND status='review')
      +(SELECT count(*) FROM recovery_files WHERE deleted_at IS NULL AND status='review')
      +(SELECT count(*) FROM tools WHERE deleted_at IS NULL AND status='review'))::int AS pending`);
  const f = await pool.query(`SELECT r.id, r.slug, coalesce(CASE WHEN $1='ar' THEN r.commercial_name_ar END, r.commercial_name_en) AS name,
      coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en) AS manufacturer, c.name AS chipset, r.image_path
    FROM receivers r JOIN manufacturers m ON m.id=r.manufacturer_id LEFT JOIN chipsets c ON c.id=r.chipset_id
    WHERE r.deleted_at IS NULL AND r.status='published'
    ORDER BY (r.id = (SELECT (value #>> '{}')::bigint FROM system_settings WHERE key='featured_receiver_id')) DESC NULLS LAST, (r.image_path IS NOT NULL) DESC, r.updated_at DESC LIMIT 1`, [locale]);
  const l = await pool.query(`SELECT f.id, f.version, to_char(f.release_date,'YYYY-MM-DD') AS date, sf.size_bytes,
      coalesce(CASE WHEN $1='ar' THEN r.commercial_name_ar END, r.commercial_name_en) AS device,
      coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en) AS manufacturer
    FROM firmware_files f JOIN receivers r ON r.id=f.receiver_id JOIN manufacturers m ON m.id=r.manufacturer_id
    LEFT JOIN stored_files sf ON sf.id=f.stored_file_id
    WHERE f.deleted_at IS NULL AND f.status='published' AND f.release_date IS NOT NULL
    ORDER BY f.release_date DESC, f.id DESC LIMIT 3`, [locale]);
  return { ...r, featured: f.rows[0] ?? null, latest: l.rows };
}
