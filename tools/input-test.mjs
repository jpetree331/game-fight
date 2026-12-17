// Real input test: clicks through the menu and plays with the actual keyboard and mouse.
import { mkdirSync } from 'node:fs';
mkdirSync(new URL('./shots/', import.meta.url), { recursive: true });
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const html = readFileSync(new URL('../index.html', import.meta.url));
const PORT = 5395;
const server = createServer((req, res) => {
  if (req.url === '/host') res.end(`<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin allow-popups allow-forms" src="http://127.0.0.1:${PORT}/game" style="border:0;width:1366px;height:700px"></iframe></body>`);
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1366, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${PORT}/host`);
await page.waitForTimeout(500);
const fr = page.frames()[1];
await fr.click('[data-kit="vex"]');
await fr.click('[data-mode="train"]');
await fr.click('[data-act="fight"]');
await page.waitForTimeout(400);
const st = () => fr.evaluate(() => { const m = window.__aura.state().match; const p = m.player; return { state: window.__aura.state().state, cd: p.cd.map((c) => +c.toFixed(1)), dash: +p.dashCd.toFixed(1), hp: Math.round(p.hp), x: Math.round(p.x), y: Math.round(p.y), combo: p.combo, meter: Math.round(p.meter), awake: +p.awakeT.toFixed(1), blocking: p.blocking }; });
console.log('start', JSON.stringify(await st()));
// Walk toward the first dummy (up and right of centre).
await page.mouse.move(900, 250);
await page.keyboard.down('KeyD'); await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyD'); await page.keyboard.up('KeyW');
console.log('walked', JSON.stringify(await st()));
for (const k of ['Digit1', 'Digit2', 'Digit4']) { await page.keyboard.press(k); await page.waitForTimeout(1300); }
await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up();
await page.keyboard.press('Space'); await page.waitForTimeout(300);
await page.keyboard.down('KeyF'); await page.waitForTimeout(200);
const blk = await st(); await page.keyboard.up('KeyF');
console.log('after moves', JSON.stringify(await st()), 'blocking while F held:', blk.blocking);
await fr.evaluate(() => { window.__aura.state().match.player.meter = 100; });
await page.keyboard.press('KeyG'); await page.waitForTimeout(300);
console.log('after G', JSON.stringify(await st()));
await page.screenshot({ path: new URL('./shots/input-awaken.png', import.meta.url).pathname.slice(1) });
await page.keyboard.press('Escape'); await page.waitForTimeout(200);
console.log('after Esc', (await st()).state);
await page.screenshot({ path: new URL('./shots/input-pause.png', import.meta.url).pathname.slice(1) });
await fr.click('[data-act="resume"]'); await page.waitForTimeout(200);
console.log('after resume', (await st()).state);
console.log('errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
