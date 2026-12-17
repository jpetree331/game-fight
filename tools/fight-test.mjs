// Match test: the player is driven by the bot AI ("autoplay"), and whole
// matches run at 4x speed inside a sandboxed, cross-origin iframe like a
// Google Sites embed. Checks for page errors, that matches end, and how the
// KOs spread out; saves screenshots along the way.
//
//   npm run fight --  [kit] [mode] [diff]   (defaults: every kit, bg, normal)

import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';

const here = (p) => new URL(p, import.meta.url);
const html = readFileSync(here('../index.html'));
mkdirSync(here('./shots/'), { recursive: true });
const PORT = 5394;
const server = createServer((req, res) => {
  if (req.url === '/host') {
    res.end(`<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
      src="http://127.0.0.1:${PORT}/game" style="border:0;width:1366px;height:700px"></iframe></body>`);
  } else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });

const kits = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['kaito', 'rin', 'vex', 'goro'];
const mode = process.argv[3] || 'bg';
const diff = process.argv[4] || 'normal';
let bad = false;
for (const kit of kits) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(`http://localhost:${PORT}/host`);
  await page.waitForTimeout(600);
  if (kit === kits[0]) await page.screenshot({ path: here('./shots/menu.png').pathname.slice(1) });
  const frame = page.frames()[1];
  await frame.evaluate(({ kit, mode, diff }) => { window.__auraAuto = true; window.__auraSpeed = 4; window.__aura.start(mode, kit, diff); }, { kit, mode, diff });
  const t0 = Date.now();
  let shots = 0, done = false, maxCombo = 0, awakened = 0;
  const seen = new Set();
  while (Date.now() - t0 < (mode === 'train' ? 20000 : 90000)) {
    await page.waitForTimeout(1500);
    const s = await frame.evaluate(() => {
      const { state, match } = window.__aura.state();
      if (!match) return { state };
      const p = match.player;
      return { state, t: match.t, combo: p.combo, aw: match.fighters.filter((f) => f.awakeT > 0).length,
        acts: match.fighters.map((f) => f.action ? f.action.def.name || 'm1' : '').filter(Boolean),
        nan: match.fighters.some((f) => !isFinite(f.x) || !isFinite(f.y) || !isFinite(f.hp)) };
    });
    if (s.nan) { errors.push('NaN position or HP'); break; }
    maxCombo = Math.max(maxCombo, s.combo || 0);
    awakened = Math.max(awakened, s.aw || 0);
    (s.acts || []).forEach((a) => seen.add(a));
    if (shots < 3 && s.t > 8 + shots * 25) { await page.screenshot({ path: here(`./shots/${kit}-${mode}-${shots}.png`).pathname.slice(1) }); shots++; }
    if (s.state !== 'play') { done = true; break; }
  }
  await page.waitForTimeout(1500);
  const res = await frame.evaluate(() => {
    const { match } = window.__aura.state();
    return { t: Math.round(match.t), board: match.fighters.map((f) => `${f.name}(${f.kit.name}) ${f.kills}/${f.deaths}`).join(', ') };
  });
  await page.screenshot({ path: here(`./shots/${kit}-${mode}-end.png`).pathname.slice(1) });
  console.log(`\n== ${kit} ${mode} ${diff}: ${done ? 'ended' : 'DID NOT END'} after ${res.t}s game time`);
  console.log('   ' + res.board);
  console.log(`   best player combo ${maxCombo}, awakenings seen ${awakened}, moves seen: ${[...seen].join(', ')}`);
  console.log('   errors: ' + (errors.length ? errors.join(' | ') : 'none'));
  if (errors.length || (!done && mode !== 'train')) bad = true;
  await page.close();
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
