import EmbeddedPostgres from 'embedded-postgres'; import fs from 'fs';
const dir = new URL('./data', import.meta.url).pathname;
const pg = new EmbeddedPostgres({ databaseDir: dir, user: 'shadysat', password: 'shadysat', port: 5433, persistent: true, onLog: () => {}, onError: () => {} });
if (!fs.existsSync(dir + '/PG_VERSION')) await pg.initialise();
await pg.start();
try { await pg.createDatabase('shadysat'); } catch (e) { if (!/exists/.test(String(e))) throw e; }
console.log('postgres ready on 5433 (db shadysat)');
process.on('SIGINT', async () => { await pg.stop(); process.exit(0); });
process.on('SIGTERM', async () => { await pg.stop(); process.exit(0); });
setInterval(() => {}, 1 << 30);
