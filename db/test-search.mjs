// Runs against a throwaway database (shadysat_test) with clearly labelled fixtures. Never touches the real database.
import pg from 'pg';
import { migrate } from './migrate.mjs';
import { search, reindexAll, suggest, logSearch, popular, clearAliasCache } from '../src/lib/search/engine.mjs';
import { seedFixtures } from './fixtures.mjs';
import { normalize, arabicInsensitiveRegex } from '../src/lib/search/normalize.mjs';
const base = 'postgres://shadysat:shadysat@localhost:5433/';
const admin = new pg.Client({ connectionString: base + 'postgres' }); await admin.connect();
await admin.query('DROP DATABASE IF EXISTS shadysat_test'); await admin.query('CREATE DATABASE shadysat_test'); await admin.end();
const db = new pg.Client({ connectionString: base + 'shadysat_test' }); await db.connect();
await migrate(db);
const q = (s, a) => db.query(s, a);
await seedFixtures(db);
console.log('indexed docs:', await reindexAll(db));
// ---- assertions ----
let fail = 0; const ok = (n, c, extra = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  -> ' + extra)); if (!c) fail++; };
const top = async (query, p = {}) => (await search(db, { q: query, ...p }));
const titles = (r) => r.results.map((x) => `${x.doc_kind}:${x.title_en || x.title_ar}`);
let r;
r = await top('Starsat 2000 HD Extreme'); ok('exact device name -> device first', r.results[0]?.doc_kind === 'receiver' && r.results[0].title_en === 'Starsat 2000 HD Extreme', titles(r));
r = await top('Tiger T3000'); ok('Tiger T3000 finds tiger docs, device first', r.results[0]?.doc_kind === 'receiver' && r.results[0].title_en === 'Tiger T3000', titles(r));
r = await top('Software Version 2.15'); ok('"Software Version 2.15" -> firmware 2.15 first', r.results[0]?.version === '2.15' && r.results[0].doc_kind === 'firmware', titles(r));
r = await top('ملف قنوات Starsat'); ok('Arabic+English "ملف قنوات Starsat" -> channel file first', r.results[0]?.doc_kind === 'channelfile', titles(r));
r = await top('ملف Boot'); ok('"ملف Boot" -> boot kind', r.results.length >= 1 && r.results.every((x) => x.doc_kind === 'boot'), titles(r));
r = await top('Dump File'); ok('"Dump File" -> dump kind', r.results.length === 1 && r.results[0].doc_kind === 'dump', titles(r));
r = await top('ستارسات'); ok('Arabic brand finds English-named docs (alias)', r.results.some((x) => x.title_en === 'Starsat 2000 HD Extreme'), titles(r));
r = await top('starsat'); ok('English brand finds Arabic-titled firmware', r.results.some((x) => x.doc_kind === 'firmware'), titles(r));
r = await top('سوفت ستارسات'); ok('Arabic query "سوفت ستارسات" -> firmware first', r.results[0]?.doc_kind === 'firmware', titles(r));
r = await top('اكستريم'); ok('Arabic-only partial word matches', r.total >= 1, titles(r));
r = await top('starsat 20'); ok('partial number "starsat 20"', r.results.some((x) => x.title_en?.includes('2000')), titles(r));
r = await top('Tige'); ok('partial prefix "Tige"', r.results.some((x) => /Tiger/.test(x.title_en)), titles(r));
r = await top('starsta 2000'); ok('typo "starsta 2000" still finds Starsat', r.results.some((x) => /Starsat 2000/.test(x.title_en)), titles(r));
r = await top('tigr t3000'); ok('typo "tigr t3000" finds Tiger', r.results.some((x) => /Tiger T3000/.test(x.title_en)), titles(r));
r = await top('starsat2000hd'); ok('no-space "starsat2000hd"', r.results[0]?.title_en?.startsWith('Starsat 2000 HD'), titles(r));
r = await top('اكستريم'.replace('ا', 'أ')); ok('hamza variant normalises', r.total >= 1, titles(r));
r = await top('ستارسات ٢٠٠٠'); ok('Arabic-Indic digits', r.results.some((x) => /2000/.test(x.title_en || '')), titles(r));
r = await top('GX6605S'); ok('chipset name finds devices and files', r.results.some((x) => x.doc_kind === 'receiver'), titles(r));
r = await top('Hidden Draft'); ok('draft device never searchable', r.total === 0, titles(r));
r = await top('Tiger T3000 Software'); ok('review-state firmware not searchable', !r.results.some((x) => x.doc_kind === 'firmware'), titles(r));
r = await top('tigre t3000'); ok('typo/insertion "tigre t3000" finds Tiger', r.results.some((x) => /Tiger T3000/.test(x.title_en)), titles(r));
r = await top('zzzzqqq'); ok('no results is an empty list', r.total === 0 && r.results.length === 0);
r = await top('الجهاز عالق'); ok('troubleshooting article by Arabic text', r.results[0]?.doc_kind === 'troubleshooting', titles(r));
r = await top('عطل'); ok('kind word alone "عطل" lists troubleshooting', r.results.length >= 1 && r.results.every((x) => x.doc_kind === 'troubleshooting'), titles(r));
// filters
r = await top('starsat', { kind: 'firmware' }); ok('filter kind=firmware', r.results.length === 2 && r.results.every((x) => x.doc_kind === 'firmware'), titles(r));
r = await top('', { manufacturer: 2 }); ok('filter manufacturer=Tiger (empty query)', r.results.length >= 2 && r.results.every((x) => /Tiger|تايجر|دمب|بوت/.test((x.title_en || '') + (x.title_ar || ''))), titles(r));
r = await top('', { chipset: 2 }); ok('filter chipset', r.total >= 1 && r.results.every((x) => /Tiger|تايجر|دمب|بوت/.test((x.title_en || '') + (x.title_ar || ''))), titles(r));
r = await top('', { ext: 'bin' }); ok('filter file type .bin', r.total === 3, titles(r));
r = await top('starsat', { version: '2.1' }); ok('filter version partial', r.results.length === 2, titles(r));
r = await top('starsat', { from: '2026-01-01', kind: 'firmware' }); ok('filter date from', r.results.length === 1 && r.results[0].version === '2.15', titles(r));
r = await top('', { minSize: 5000000 }); ok('filter min size', r.total === 2 && r.results.every((x) => x.size_bytes >= 5000000), titles(r));
r = await top('', { compat: 'confirmed' }); ok('filter compat=confirmed', r.total === 1 && r.results[0].version === '2.15', titles(r));
r = await top('', { compat: 'none', kind: 'firmware' }); ok('filter compat=none (no evidence) incl. firmware 2.10', r.results.some((x) => x.version === '2.10'), titles(r));
r = await top('tiger', { downloadable: '1' }); ok('filter downloadable excludes unavailable boot file', r.results.every((x) => x.downloadable) && !r.results.some((x) => x.doc_kind === 'boot'), titles(r));
r = await top('', { deviceType: 'receiver', kind: 'receiver' }); ok('filter device type', r.total === 3, titles(r));
// sorting & paging
r = await top('starsat', { kind: 'firmware', sort: 'newest' }); ok('sort newest', r.results[0].version === '2.15');
r = await top('starsat', { kind: 'firmware', sort: 'oldest' }); ok('sort oldest', r.results[0].version === '2.10');
r = await top('', { sort: 'size_desc' }); ok('sort size desc', r.results[0].size_bytes >= r.results[1].size_bytes);
r = await top('', { limit: 2, offset: 0 }); const r2 = await top('', { limit: 2, offset: 2 }); ok('paging gives different pages, same total', r.total === r2.total && r.results[0].entity_id !== r2.results[0]?.entity_id || r.results[0].entity_type !== r2.results[0].entity_type);
ok('facets per kind present', Object.keys((await top('starsat')).facets).length >= 3);
ok('downloadable flag only for available stored file', (await top('starsat 2.15')).results.find((x) => x.doc_kind === 'firmware' && x.version === '2.15').downloadable === true);
// injection / odd input
r = await top(`'; DROP TABLE users; --`); ok('SQL-injection string is inert', r.total === 0); r = await top('starzat 2000 hd'); ok('typo "starzat"', r.results.some((x) => /Starsat 2000/.test(x.title_en)), titles(r)); r = await top('starsat 2000 unrelatedword'); ok('extra unknown word excludes everything (all tokens required)', r.total === 0, titles(r));
ok('users table still there', (await q('select count(*) from users')).rows.length === 1);
r = await top('%%%___'); ok('wildcard-only query is safe', r.total >= 0);
r = await top('a'.repeat(500)); ok('very long query ok', r.total === 0);
// suggest, log, popular
{ const sg = await suggest(db, 'starsat 2000'); ok('suggest returns unique titles', sg.length >= 2 && new Set(sg.map((x) => x.title_en + '|' + x.title_ar)).size === sg.length, JSON.stringify(sg.map((x) => x.title_en))); }
await logSearch(db, { q: 'Starsat 2000', visitorId: 'v1', resultCount: 3 }); await logSearch(db, { q: 'ستارسات 2000', visitorId: 'v2', resultCount: 3 }); await logSearch(db, { q: 'nothingfound', visitorId: 'v1', resultCount: 0 });
const pop = await popular(db); ok('popular excludes zero-result queries', pop.length === 2 && !pop.some((x) => x.q === 'nothingfound'), JSON.stringify(pop));
// highlight regex
const re = arabicInsensitiveRegex([normalize('اكستريم')]); ok('highlight regex finds hamza variant', 'سوفت أكستريم'.replace(re, '<m>$1</m>').includes('<m>'));
// speed
const t0 = Date.now(); for (let i = 0; i < 20; i++) await top('starsat 2000'); ok(`20 searches fast (${Date.now() - t0}ms)`, Date.now() - t0 < 3000);
await db.end();
const a2 = new pg.Client({ connectionString: base + 'postgres' }); await a2.connect(); await a2.query('DROP DATABASE shadysat_test'); await a2.end();
console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED'); process.exit(fail ? 1 : 0);
