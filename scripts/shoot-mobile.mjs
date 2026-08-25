import puppeteer from 'puppeteer-core';

const OUT = process.argv[2] || '../shotsm';
const URL = process.env.TURL || 'http://localhost:5174/';
const exe = process.env.BEXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=390,844', '--hide-scrollbars', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const errors = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) errors.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

await page.goto(URL, { waitUntil: 'networkidle0', timeout: 45000 });
await sleep(2800);

async function shotAt(name, scrollY) {
  await page.evaluate((y) => window.scrollTo(0, y), scrollY);
  await sleep(8000);
  try {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log('shot', name);
  } catch (e) {
    console.log('SHOTFAIL', name, String(e.message).slice(0, 80));
  }
}
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
console.log('totalScroll:', total);

const stops = await page.evaluate(() => {
  const vh = innerHeight;
  const t = (id) => document.getElementById(id).offsetTop;
  const h = (id) => document.getElementById(id).offsetHeight;
  const max = document.documentElement.scrollHeight - vh;
  return [
    ['m-00-hero', 0],
    ['m-01-design', t('design') + h('design') * 0.25],
    ['m-03-features', t('features') - vh * 0.05],
    ['m-05-tech-mid', t('tech') + (h('tech') - vh) * 0.52],
    ['m-07-specs', t('specs') - vh * 0.02],
    ['m-08-story', t('story') + vh * 0.3],
    ['m-09-cta', max]
  ].map(([n, y]) => [n, Math.max(0, Math.min(max, Math.round(y)))]);
});
for (const [n, y] of stops) await shotAt(n, y);

await page.evaluate(() => window.scrollTo(0, 0));
await sleep(800);
await page.tap('#burger');
await sleep(900);
await page.screenshot({ path: `${OUT}/m-10-menu.png` });
console.log('shot m-10-menu');

console.log('ERRORS:');
if (!errors.length) console.log('  none');
for (const e of [...new Set(errors)].slice(0, 20)) console.log(' ', e);
await browser.close();
