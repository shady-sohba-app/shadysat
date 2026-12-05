import pg from 'pg';
const c = new pg.Client({ connectionString: 'postgres://shadysat:shadysat@localhost:5433/shadysat' }); await c.connect();
const spec='users roles receivers receiver_models manufacturers chipsets hardware_versions firmware_files channel_files boot_files dump_files recovery_files tools satellites transponders channels services tutorials troubleshooting_articles categories tags file_versions file_compatibility sources source_imports download_records download_logs search_logs favorites reports notifications system_settings audit_logs'.split(' ');
const have=new Set((await c.query("select table_name from information_schema.tables where table_schema='public'")).rows.map(r=>r.table_name));
console.log('spec tables missing:', spec.filter(t=>!have.has(t)), 'total tables:', have.size);
const fails=[];
async function mustFail(name,sql){ try{ await c.query('BEGIN'); await c.query(sql); fails.push('NOT REJECTED: '+name);}catch(e){console.log('rejected ok:',name)} finally{await c.query('ROLLBACK')} }
await mustFail('source public_display=true',"insert into sources(name,kind,public_display) values('x','rss',true)");
await mustFail('source interval<10s',"insert into sources(name,kind,min_interval_seconds) values('x','rss',5)");
await mustFail('stored_file proxy without url',"insert into stored_files(original_filename,storage_mode) values('a.bin','proxy')");
await mustFail('dup sha256',"insert into stored_files(original_filename,storage_mode,storage_key,sha256) values('a','local','k',repeat('a',64)),('b','local','k2',repeat('a',64))");
await mustFail('bad transponder pol',"insert into satellites(slug,name_en) values('s','S'); insert into transponders(satellite_id,frequency_mhz,polarization,symbol_rate) select id,11000,'X',27500 from satellites");
console.log('trgm:', (await c.query("select similarity('starsat 2000','starsat2000hd') s")).rows[0].s);
console.log(fails.length?fails:'all constraints behave');
await c.end();
