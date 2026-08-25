import puppeteer from 'puppeteer-core';

const exe = process.env.BEXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = process.env.TURL || 'http://localhost:5174/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: exe,
  headless: true,
  args: ['--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1366,850', '--hide-scrollbars', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
await page.setViewport({ width: 1366, height: 850 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(URL, { waitUntil: 'networkidle0' });
await sleep(2500);

const results = [];

await page.mouse.move(683, 425);
await page.mouse.down();
for (let i = 1; i <= 8; i++) {
  await page.mouse.move(683 + i * 30, 425);
  await sleep(40);
}
await page.mouse.up();
results.push(['drag-rotate smoke (no crash)', true, '']);

const y0 = await page.evaluate(() => window.scrollY);
await page.click('.cta-row a[href="#tech"]');
await sleep(2500);
const y1 = await page.evaluate(() => window.scrollY);
results.push(['See inside scrolls to tech', y1 > y0 + 1000, `${y0} -> ${y1}`]);

await page.evaluate(() => window.scrollTo(0, 0));
await sleep(1200);
await page.click('header [data-open-reserve]');
await sleep(700);
const modalOpen = await page.evaluate(() => document.getElementById('modal').classList.contains('open'));
results.push(['modal opens', modalOpen, '']);
await page.screenshot({ path: '../shots2/x-modal.png' });

await page.type('#rsv-email', 'not-an-email');
await page.click('#rsv-form button[type=submit]');
await sleep(300);
const errShown = await page.evaluate(() => !document.getElementById('rsv-err').hidden);
results.push(['invalid email shows error', errShown, '']);

await page.evaluate(() => { document.getElementById('rsv-email').value = ''; });
await page.type('#rsv-email', 'ada@earth.net');
await page.click('#rsv-form button[type=submit]');
await sleep(900);
const success = await page.evaluate(() => !document.getElementById('rsv-done').hidden);
results.push(['valid email shows success', success, '']);
await page.screenshot({ path: '../shots2/x-modal-success.png' });

await page.keyboard.press('Escape');
await sleep(600);
const modalClosed = await page.evaluate(() => !document.getElementById('modal').classList.contains('open'));
results.push(['escape closes modal', modalClosed, '']);

const dlPromise = new Promise((res) => {
  page.browser().once('targetcreated', () => res(true));
  setTimeout(() => res(false), 6000);
});
await page.evaluate(() => window.scrollTo(0, 0));
await sleep(1500);
await page.click('#specdl');
const dl = await dlPromise;
results.push(['spec sheet download triggers', dl, '']);

const navHidden = await page.evaluate(() => {
  window.scrollTo(0, 2000);
  return new Promise((r) => setTimeout(() => r(document.getElementById('nav').classList.contains('scrolled')), 600));
});
results.push(['nav gains scrolled state', navHidden, '']);

console.log('RESULTS:');
for (const [name, ok, info] of results) console.log(` ${ok ? 'PASS' : 'FAIL'}  ${name}  ${info}`);
console.log('PAGEERRORS:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
