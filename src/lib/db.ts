import { Pool } from 'pg';
const g = globalThis as unknown as { __pool?: Pool };
export const pool = g.__pool ?? new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://shadysat:shadysat@localhost:5433/shadysat', max: 8 });
if (!g.__pool) g.__pool = pool;
