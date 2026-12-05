import pg from 'pg'; import { migrate } from './migrate.mjs'; import { seedFixtures } from './fixtures.mjs'; import { reindexAll } from '../src/lib/search/engine.mjs';
const name = process.argv[2] || 'shadysat_e2e'; const base = 'postgres://shadysat:shadysat@localhost:5433/';
const a = new pg.Client({ connectionString: base + 'postgres' }); await a.connect(); await a.query(`DROP DATABASE IF EXISTS ${name}`); await a.query(`CREATE DATABASE ${name}`); await a.end();
const db = new pg.Client({ connectionString: base + name }); await db.connect(); await migrate(db); await seedFixtures(db); console.log('docs', await reindexAll(db)); await db.end();
