// Art review captures (after the art-pipeline practice: same scenes before and
// after every pass). Math.random is seeded so scenes repeat. Writes
// tools/shots/review-<label>-*.png:
//   lineup   the four fighters at real size, and the same crop at 3x
//   fight    an autoplay Battlegrounds fight at fixed moments
//
//   npm run review -- <label>
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';

const label = process.argv[2] || 'now';
const here = (p) => new URL(p, import.meta.url).pathname.slice(1);
mkdirSync(here('./shots/'), { recursive: true });
const html = readFileSync(new URL('../index.html', import.meta.url));
const PORT = 5397;
const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(html); });
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const seed = `(() => { let s = 12345; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
const errors = [];

for (const scale of [1, 3]) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 700 }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed);
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.__auraAuto = false; window.__aura.lineup(); });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: here(`./shots/review-${label}-lineup-${scale}x.png`), clip: { x: 560, y: 210, width: 520, height: 230 } });
  await page.close();
}
const page = await browser.newPage({ viewport: { width: 1366, height: 700 } });
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(seed);
await page.goto(`http://127.0.0.1:${PORT}/`);
await page.waitForTimeout(400);
await page.screenshot({ path: here(`./shots/review-${label}-menu.png`) });
await page.evaluate(() => { window.__auraAuto = true; window.__auraSpeed = 2; window.__aura.start('bg', 'kaito', 'normal'); });
for (const t of [4, 10, 18]) {
  await page.waitForFunction((t) => window.__aura.state().match.t >= t, t, { timeout: 60000, polling: 50 });
  await page.screenshot({ path: here(`./shots/review-${label}-fight-${t}s.png`) });
}
// Awakening look: force the player's meter full and awaken.
await page.evaluate(() => { const p = window.__aura.state().match.player; p.meter = 100; p.awakeT = 15; });
await page.waitForTimeout(700);
await page.screenshot({ path: here(`./shots/review-${label}-awake.png`) });
console.log('captured', label, 'errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
