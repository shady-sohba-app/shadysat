import puppeteer from 'puppeteer-core';
const [,, name, path, w='390', h='844'] = process.argv;
const br = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--disable-gpu'], headless: 'new' });
const pg = await br.newPage(); await pg.setViewport({ width: +w, height: +h, deviceScaleFactor: 2 });
await pg.goto('http://localhost:3100'+path, { waitUntil: 'domcontentloaded' }); await new Promise(r=>setTimeout(r,1800));
await pg.screenshot({ path: 'concept/'+name+'.png' }); await br.close();
