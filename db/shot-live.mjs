import puppeteer from 'puppeteer-core';
const [,, name, url, w='390', h='844', click] = process.argv;
const br = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'], headless: 'new' });
const pg = await br.newPage(); await pg.setViewport({ width: +w, height: +h, deviceScaleFactor: 2 });
await pg.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await new Promise(r=>setTimeout(r,3000));
if (click) { await pg.evaluate(()=>document.querySelector('.orb')?.click()); await new Promise(r=>setTimeout(r,1200)); }
await pg.screenshot({ path: '/downloads/'+name+'.png' });
console.log('saved', name);
await br.close();
