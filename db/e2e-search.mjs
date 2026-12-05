import puppeteer from 'puppeteer-core';
const B = 'http://localhost:3100'; let fail = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' -> ' + x)); if (!c) fail++; };
const br = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'], headless: 'new' });
const pg = await br.newPage(); await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url().replace(B, '')));
await pg.goto(B + '/ar/search', { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.sbox input'); await pg.evaluate(() => { window.__marker = 'same-document'; });
const cards = () => pg.$$eval('article.rc', (a) => a.map((x) => x.innerText.replace(/\s+/g, ' ')));
const waitCards = (min = 1) => pg.waitForFunction((m) => document.querySelectorAll('article.rc').length >= m, { timeout: 8000 }, min);
ok('empty initial state shown (no query)', (await pg.$eval('.rlist', (e) => e.innerText)).includes('اكتب اسم جهاز'));
await pg.type('.sbox input', 'ستارسات 2000', { delay: 40 }); await waitCards(2);
let c = await cards(); ok('Arabic query returns Starsat results live', c.length >= 3 && c.some((x) => x.includes('ستارسات 2000 اتش دي')), c.join(' || '));
ok('no page reload while typing/searching (document survived)', (await pg.evaluate(() => window.__marker)) === 'same-document');
ok('match highlighted', (await pg.$$('article.rc mark')).length > 0);
ok('URL kept query for back/refresh', (await pg.url()).includes('q='));
await pg.screenshot({ path: 'concept/s-ar.png' });
// download button only for available files
const dlCount = await pg.$$eval('article.rc a.btn:not(.ghost)', (a) => a.map((x) => x.getAttribute('href')));
ok('download buttons only on downloadable files, via platform endpoint', dlCount.length >= 1 && dlCount.every((h) => h.startsWith('/api/download/')), dlCount.join());
// typo
await pg.$eval('.sbox input', (i) => { i.value = ''; }); await pg.click('.sbox input', { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.type('.sbox input', 'tigr t3000', { delay: 30 });
await pg.waitForFunction(() => [...document.querySelectorAll('article.rc')].some((a) => a.innerText.includes('تايجر')), { timeout: 8000 }).then(() => ok('typo "tigr t3000" finds Tiger live', true)).catch(() => ok('typo finds Tiger live', false, 'timeout'));
// kind tab
await pg.$$eval('.tabs button', (b) => b.find((x) => x.innerText.includes('Dump'))?.click()); await new Promise((r) => setTimeout(r, 700));
c = await cards(); ok('kind tab filters to Dump', c.length === 1 && c[0].includes('Dump'), c.join('||'));
await pg.$$eval('.tabs button', (b) => b[0].click());
// filters sheet
await pg.click('.sflt'); await pg.waitForSelector('.fsheet'); 
await pg.select('.fsheet select:nth-of-type(1)', ...(await pg.$$eval('.fsheet select:nth-of-type(1) option', (o) => [o[1].value])));
await pg.screenshot({ path: 'concept/s-filters.png' });
await pg.$$eval('.fsheet .btn', (b) => b[b.length - 1].click()); await new Promise((r) => setTimeout(r, 800));
ok('filter applied shows count badge and URL param', (await pg.$eval('.sflt b', (e) => e.innerText)) === '1' && (await pg.url()).includes('manufacturer='));
// empty
await pg.click('.sbox input', { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.$eval('.sflt', (e) => e.click()); await pg.waitForSelector('.fsheet'); await pg.$$eval('.fsheet .btn', (b) => b[0].click()); await new Promise((r) => setTimeout(r, 400));
await pg.type('.sbox input', 'zzzzqqq', { delay: 20 }); await pg.waitForFunction(() => document.querySelector('.rlist .empty')?.innerText.includes('مفيش نتائج'), { timeout: 8000 }).then(() => ok('no-match empty state', true)).catch(() => ok('no-match empty state', false));
// refresh restores
await pg.goto(B + '/ar/search?q=%D8%B3%D9%88%D9%81%D8%AA+2.15', { waitUntil: 'domcontentloaded' }); await waitCards(1);
c = await cards(); ok('deep link/refresh restores query and results ("سوفت 2.15")', (await pg.$eval('.sbox input', (i) => i.value)) === 'سوفت 2.15' && c[0].includes('2.15'), c.join('||'));
// history + suggestions
await pg.type('.sbox input', ' ', { delay: 10 }); await pg.$eval('.sbox input', (i) => i.blur());
await pg.goto(B + '/ar/search', { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.sbox input'); await new Promise((r) => setTimeout(r, 800)); await pg.click('.sbox input'); await new Promise((r) => setTimeout(r, 600));
ok('focus shows panel (history or hint)', !!(await pg.$('.spanel')));
// English + RTL/LTR
const pe = await br.newPage(); await pe.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 }); await pe.goto(B + '/en/search', { waitUntil: 'domcontentloaded' }); await pe.waitForSelector('.sbox input'); await new Promise((r) => setTimeout(r, 800));
ok('English page is LTR', (await pe.$eval('html', (h) => h.dir)) === 'ltr');
await pe.type('.sbox input', 'Software Version 2.15', { delay: 20 }); await pe.waitForSelector('article.rc', { timeout: 8000 });
const e1 = await pe.$eval('article.rc', (a) => a.innerText.replace(/\s+/g, ' ')); ok('English query -> firmware 2.15 first, English labels', e1.includes('Firmware') && e1.includes('2.15') && e1.includes('Confirmed compatible'), e1);
await pe.screenshot({ path: 'concept/s-en.png' });
ok('no browser errors', errs.length === 0, errs.join(' | '));
await br.close(); console.log(fail ? `${fail} FAILED` : 'E2E ALL PASSED'); process.exit(fail ? 1 : 0);
