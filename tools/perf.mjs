// Frame-time check on a slowed CPU (4x throttle stands in for a school Chromebook):
// a 6-fighter Battlegrounds fight. Reports main-thread busy time and frame intervals.
//   npm run perf -- [path/to/other.html]   (to compare against an older build)
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const html = readFileSync(process.argv[2] || new URL('../index.html', import.meta.url));
const PORT = 5398;
const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(html); });
await new Promise((r) => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 700 } });
const cdp = await page.context().newCDPSession(page);
await page.goto(`http://127.0.0.1:${PORT}/`);
await page.evaluate(() => { window.__auraAuto = true; window.__aura.start('bg', 'vex', 'normal'); });
await page.waitForTimeout(3000);
await cdp.send('Performance.enable');
const busy = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const g = (n) => m.find((x) => x.name === n).value; return { task: g('TaskDuration'), t: g('Timestamp') }; };
for (const rate of [1, 4]) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const b0 = await busy();
  const r = await page.evaluate(() => new Promise((res) => {
    const ts = []; let last = performance.now();
    function f(now) { ts.push(now - last); last = now; if (ts.length < 240) requestAnimationFrame(f); else res(ts); }
    requestAnimationFrame(f);
  }));
  r.sort((a, b) => a - b);
  const avg = r.reduce((a, b) => a + b, 0) / r.length;
  const b1 = await busy();
  console.log(`cpu x${rate}: main thread busy ${(100 * (b1.task - b0.task) / (b1.t - b0.t)).toFixed(0)}% of the time; avg ${avg.toFixed(1)} ms/frame (${(1000 / avg).toFixed(0)} fps), p95 ${r[Math.floor(r.length * 0.95)].toFixed(1)} ms`);
}
await browser.close(); server.close();
