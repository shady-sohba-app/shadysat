import { pool } from './db';
export type Locale = 'ar' | 'en';

const nameCol = `coalesce(CASE WHEN $1='ar' THEN r.commercial_name_ar END, r.commercial_name_en)`;
const mfrCol = `coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en)`;

export type DeviceRow = { id: number; slug: string; name: string; manufacturer: string; device_type: string | null; image_path: string | null };
export type Page<T> = { rows: T[]; total: number; page: number; pages: number };

export const PAGE_SIZE = 24;

export async function listManufacturers(locale: Locale) {
  const { rows } = await pool.query(
    `SELECT m.id, m.slug, coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en) AS name, count(r.id)::int AS n
     FROM manufacturers m LEFT JOIN receivers r ON r.manufacturer_id=m.id AND r.status='published' AND r.deleted_at IS NULL
     GROUP BY m.id, m.slug, m.name_ar, m.name_en HAVING count(r.id) > 0 ORDER BY n DESC`, [locale]);
  return rows as { id: number; slug: string; name: string; n: number }[];
}

export async function listDevices(locale: Locale, page = 1, mfr?: string): Promise<Page<DeviceRow>> {
  const off = (Math.max(page, 1) - 1) * PAGE_SIZE;
  const { rows } = await pool.query(
    `SELECT r.id, r.slug, ${nameCol} AS name, ${mfrCol} AS manufacturer, r.device_type, r.image_path,
            count(*) OVER ()::int AS total
     FROM receivers r JOIN manufacturers m ON m.id=r.manufacturer_id
     WHERE r.status='published' AND r.deleted_at IS NULL AND ($2::text IS NULL OR m.slug=$2)
     ORDER BY m.name_en, r.commercial_name_en
     LIMIT ${PAGE_SIZE} OFFSET ${off}`, [locale, mfr ?? null]);
  const total = rows[0]?.total ?? 0;
  return { rows: rows.map(({ total: _t, ...r }) => r) as DeviceRow[], total, page: Math.max(page, 1), pages: Math.max(Math.ceil(total / PAGE_SIZE), 1) };
}

export type DeviceDetail = {
  id: number; slug: string; name: string; manufacturer: string; manufacturer_slug: string;
  device_type: string | null; image_path: string | null; specs: Record<string, unknown> | null;
  firmware: { id: number; version: string | null; date: string | null; size: number | null; ext: string | null; file_name: string | null }[];
  channels: { id: number; title: string; date: string | null; size: number | null; file_name: string | null }[];
};

export async function getDevice(locale: Locale, slug: string): Promise<DeviceDetail | null> {
  const { rows } = await pool.query(
    `SELECT r.id, r.slug, ${nameCol} AS name, ${mfrCol} AS manufacturer, m.slug AS manufacturer_slug,
            r.device_type, r.image_path, r.specs
     FROM receivers r JOIN manufacturers m ON m.id=r.manufacturer_id
     WHERE r.slug=$2 AND r.status='published' AND r.deleted_at IS NULL`, [locale, slug]);
  const d = rows[0]; if (!d) return null;
  const fw = await pool.query(
    `SELECT f.id, f.version, to_char(f.release_date,'YYYY-MM-DD') AS date, sf.size_bytes AS size, sf.extension AS ext, sf.original_filename AS file_name
     FROM firmware_files f LEFT JOIN stored_files sf ON sf.id=f.stored_file_id
     WHERE f.receiver_id=$1 AND f.status='published' AND f.deleted_at IS NULL
     ORDER BY f.release_date DESC NULLS LAST, f.id DESC`, [d.id]);
  const ch = await pool.query(
    `SELECT c.id, coalesce(CASE WHEN $2='ar' THEN c.title_ar END, c.title_en) AS title,
            to_char(c.updated_on,'YYYY-MM-DD') AS date, sf.size_bytes AS size, sf.original_filename AS file_name
     FROM channel_files c LEFT JOIN stored_files sf ON sf.id=c.stored_file_id
     WHERE c.receiver_id=$1 AND c.status='published' AND c.deleted_at IS NULL
     ORDER BY c.updated_on DESC NULLS LAST, c.id DESC`, [d.id, locale]);
  return { ...d, firmware: fw.rows, channels: ch.rows };
}

export type FileRow = { id: number; title: string; device: string | null; manufacturer: string | null; version: string | null; date: string | null; size: number | null; ext: string | null; file_name: string | null };

export async function listFirmware(locale: Locale, page = 1): Promise<Page<FileRow>> {
  const off = (Math.max(page, 1) - 1) * PAGE_SIZE;
  const { rows } = await pool.query(
    `SELECT f.id, f.version,
            coalesce(CASE WHEN $1='ar' THEN r.commercial_name_ar END, r.commercial_name_en) AS device,
            coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en) AS manufacturer,
            to_char(f.release_date,'YYYY-MM-DD') AS date, sf.size_bytes AS size, sf.extension AS ext, sf.original_filename AS file_name,
            count(*) OVER ()::int AS total
     FROM firmware_files f JOIN receivers r ON r.id=f.receiver_id JOIN manufacturers m ON m.id=r.manufacturer_id
     LEFT JOIN stored_files sf ON sf.id=f.stored_file_id
     WHERE f.status='published' AND f.deleted_at IS NULL
     ORDER BY f.release_date DESC NULLS LAST, f.id DESC
     LIMIT ${PAGE_SIZE} OFFSET ${off}`, [locale]);
  const total = rows[0]?.total ?? 0;
  return { rows: rows.map(({ total: _t, ...r }) => ({ ...r, title: r.version ?? r.file_name ?? '' })) as FileRow[], total, page: Math.max(page, 1), pages: Math.max(Math.ceil(total / PAGE_SIZE), 1) };
}

export async function listChannels(locale: Locale, page = 1): Promise<Page<FileRow>> {
  const off = (Math.max(page, 1) - 1) * PAGE_SIZE;
  const { rows } = await pool.query(
    `SELECT c.id, coalesce(CASE WHEN $1='ar' THEN c.title_ar END, c.title_en) AS title,
            coalesce(CASE WHEN $1='ar' THEN r.commercial_name_ar END, r.commercial_name_en) AS device,
            coalesce(CASE WHEN $1='ar' THEN m.name_ar END, m.name_en) AS manufacturer,
            to_char(c.updated_on,'YYYY-MM-DD') AS date, sf.size_bytes AS size, sf.extension AS ext, sf.original_filename AS file_name,
            count(*) OVER ()::int AS total
     FROM channel_files c LEFT JOIN receivers r ON r.id=c.receiver_id LEFT JOIN manufacturers m ON m.id=r.manufacturer_id
     LEFT JOIN stored_files sf ON sf.id=c.stored_file_id
     WHERE c.status='published' AND c.deleted_at IS NULL
     ORDER BY c.id DESC
     LIMIT ${PAGE_SIZE} OFFSET ${off}`, [locale]);
  const total = rows[0]?.total ?? 0;
  return { rows: rows.map(({ total: _t, ...r }) => r) as FileRow[], total, page: Math.max(page, 1), pages: Math.max(Math.ceil(total / PAGE_SIZE), 1) };
}
