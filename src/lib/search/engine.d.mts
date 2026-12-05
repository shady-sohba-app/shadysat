export type Row = { entity_type: string; entity_id: number; doc_kind: string; title_ar: string | null; title_en: string | null; version: string | null; summary: string; published_at: string | null; size_bytes: string | number | null; ext: string | null; compat_status: string | null; downloadable: boolean; slug: string | null; stored_file_id: number | null; receiver_id: number | null; image_path: string | null; file_name: string | null; device_ar: string | null; device_en: string | null; score: number };
export type SearchResult = { q: string; total: number; sort: string; limit: number; offset: number; tokens: string[]; kinds: string[]; facets: Record<string, number>; results: Row[] };
export function search(db: { query: (s: string, a?: unknown[]) => Promise<{ rows: any[] }> }, p?: Record<string, unknown>): Promise<SearchResult>;
export function suggest(db: any, q: string, limit?: number): Promise<{ kind: string; id: number; title_ar: string | null; title_en: string | null; entity_type: string; slug: string | null }[]>;
export function popular(db: any, limit?: number): Promise<{ q: string; n: number }[]>;
export function logSearch(db: any, a: { q: string; visitorId?: string | null; resultCount: number; filters?: unknown }): Promise<void>;
export function reindexAll(db: any): Promise<number>;
export function clearAliasCache(): void;
