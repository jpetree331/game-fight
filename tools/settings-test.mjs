// Settings test: rebinds attack to Shift (and to Ctrl, Alt and J), checks that holding the key
// chains the combo, that a moved key still works, that the arrow keys still move, and that
// bindings survive a reload.
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
const html = readFileSync(new URL('../index.html', import.meta.url));
mkdirSync(new URL('./shots/', import.meta.url), { recursive: true });
const shot = (n) => new URL('./shots/' + n, import.meta.url).pathname.slice(1);
const PORT = 5399;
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
await page.waitForTimeout(400);
let fr = page.frames()[1];
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) errors.push(msg); };

await fr.click('[data-act="settings"]');
await fr.click('[data-quick="ShiftLeft"]');
ok((await fr.textContent('[data-bind="attack"]')).includes('L-SHIFT'), 'attack quick-set to Shift');
// Rebind move 1 to Q by pressing it.
await fr.click('[data-bind="m1"]');
await page.keyboard.press('KeyQ');
ok((await fr.textContent('[data-bind="m1"]')).trim().startsWith('Q'), 'move 1 rebound to Q by pressing it');
await page.screenshot({ path: shot('settings.png') });
// Ctrl shows the warning.
await fr.click('[data-quick="ControlLeft"]');
ok(await fr.isVisible('.warn'), 'Ctrl shows the warning');
await page.screenshot({ path: shot('settings-ctrl.png') });
await fr.click('[data-quick="ShiftLeft"]');
await fr.click('[data-act="settings-back"]');
ok((await fr.textContent('#box')).includes('L-SHIFT'), 'menu controls list shows the new attack key');

// Play: training, Kaito.
await fr.click('[data-kit="kaito"]');
await fr.click('[data-mode="train"]');
await fr.click('[data-act="fight"]');
await page.waitForTimeout(300);
const st = () => fr.evaluate(() => { const p = window.__aura.state().match.player; return { x: p.x, y: p.y, idx: p.m1Idx, act: p.action ? (p.action.def.name || 'm1') : '', cd0: p.cd[0], dash: p.dashCd }; });
await page.keyboard.down('ShiftLeft');
const seen = new Set();
for (let i = 0; i < 12; i++) { await page.waitForTimeout(60); const s = await st(); seen.add(s.idx); }
await page.keyboard.up('ShiftLeft');
ok(seen.has(2) || seen.has(3), 'holding Shift chains the combo (combo steps seen: ' + [...seen].join(',') + ')');
await page.waitForTimeout(800);
await page.keyboard.press('KeyQ');
await page.waitForTimeout(100);
ok((await st()).cd0 > 0, 'Q now fires special move 1');
await page.keyboard.press('Digit1');
const a = await st(); await page.waitForTimeout(600);
const b0 = await st();
await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight');
ok((await st()).x - b0.x > 80, 'arrow keys still move');
await page.keyboard.down('KeyD'); const x0 = (await st()).x; await page.waitForTimeout(500); await page.keyboard.up('KeyD');
ok((await st()).x - x0 > 80, 'holding D moves continuously');
await page.keyboard.down('ControlLeft'); await page.keyboard.down('AltLeft'); await page.waitForTimeout(100); await page.keyboard.up('AltLeft'); await page.keyboard.up('ControlLeft');
ok((await fr.evaluate(() => window.__aura.state().state)) === 'play', 'Ctrl/Alt alone do not pause or break the game');
await page.screenshot({ path: shot('settings-hud.png') });
// Pause -> Settings -> Done returns to the pause screen.
await page.keyboard.press('Escape');
await fr.click('[data-act="settings"]');
await fr.click('[data-act="settings-back"]');
ok(await fr.isVisible('[data-act="resume"]'), 'Settings from pause goes back to pause');
// Survives a reload.
await page.reload(); await page.waitForTimeout(400); fr = page.frames()[1];
ok((await fr.textContent('#box')).includes('L-SHIFT'), 'bindings saved across reload');
await fr.click('[data-act="settings"]'); await fr.click('[data-act="reset-keys"]');
ok((await fr.textContent('[data-bind="m1"]')).trim().startsWith('1'), 'reset to defaults');
console.log('errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
