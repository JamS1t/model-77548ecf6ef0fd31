import puppeteer from 'puppeteer-core';

const OUT = process.argv[2] || '../shots';
const URL = process.env.TURL || 'http://localhost:5174/';
const exe = process.env.BEXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: true,
  dumpio: false,
  args: ['--no-first-run', '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1366,850', '--hide-scrollbars', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
await page.setViewport({ width: 1366, height: 850, deviceScaleFactor: 1 });

const errors = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) errors.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('requestfailed', (r) => errors.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));

await page.goto(URL, { waitUntil: 'networkidle0', timeout: 45000 });
await page.mouse.move(683, 425);
await sleep(2600);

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
    ['d-00-hero', 0],
    ['d-01-design', t('design') - vh * 0.05],
    ['d-02-design2', t('design') + h('design') * 0.35],
    ['d-03-features', t('features') - vh * 0.05],
    ['d-04-tech-start', t('tech') + vh * 0.35],
    ['d-05-tech-mid', t('tech') + (h('tech') - vh) * 0.52],
    ['d-06-tech-end', t('tech') + h('tech') - vh * 1.05],
    ['d-07-specs', t('specs') - vh * 0.02],
    ['d-08-story', t('story') + vh * 0.3],
    ['d-09-cta', max]
  ].map(([n, y]) => [n, Math.max(0, Math.min(max, Math.round(y)))]);
});
for (const [n, y] of stops) await shotAt(n, y);

console.log('ERRORS:');
if (!errors.length) console.log('  none');
for (const e of [...new Set(errors)].slice(0, 25)) console.log(' ', e);
await browser.close();
