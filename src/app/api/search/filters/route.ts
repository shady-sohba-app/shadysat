import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
  const [m, c, t, e, n] = await Promise.all([
    pool.query(`SELECT m.id, m.name_ar, m.name_en FROM manufacturers m WHERE m.deleted_at IS NULL AND EXISTS (SELECT 1 FROM search_documents d WHERE d.manufacturer_id=m.id) ORDER BY m.name_en`),
    pool.query(`SELECT c.id, c.name FROM chipsets c WHERE c.deleted_at IS NULL AND EXISTS (SELECT 1 FROM search_documents d WHERE d.chipset_id=c.id) ORDER BY c.name`),
    pool.query(`SELECT DISTINCT device_type FROM search_documents WHERE device_type IS NOT NULL ORDER BY 1`),
    pool.query(`SELECT DISTINCT ext FROM search_documents WHERE ext IS NOT NULL ORDER BY 1`),
    pool.query(`SELECT count(*)::int AS n FROM search_documents`),
  ]);
  return NextResponse.json({ manufacturers: m.rows, chipsets: c.rows, deviceTypes: t.rows.map((r) => r.device_type), extensions: e.rows.map((r) => r.ext), totalDocs: n.rows[0].n });
}
