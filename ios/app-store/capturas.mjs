// Capturas para el App Store (iPhone 6.9": 1320x2868 = 440x956 @3x)
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST = process.argv[2];
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(4999);

const FAKE_NOW = new Date('2026-12-09T08:30:00').getTime();
const day = (offset) => { const d = new Date(FAKE_NOW - offset * 86400000); return d.toISOString().split('T')[0]; };

const entries = {};
for (let i = 1; i <= 11; i++) entries[day(i)] = { date: day(i), completed: true, completedAt: new Date(FAKE_NOW - i * 86400000).toISOString(), people: [], personalPrayer: '', tags: [] };
entries[day(0)] = {
  date: day(0), completed: true, completedAt: new Date(FAKE_NOW).toISOString(),
  people: [
    { name: 'Mi mamá', reason: 'Salud y fortaleza', prayed: true },
    { name: 'Carlos', reason: 'Trabajo nuevo', prayed: true },
    { name: 'Mi iglesia', reason: 'Unidad y crecimiento', prayed: false }
  ],
  personalPrayer: '', tags: []
};
const seed = {
  rap_settings_v1: { theme: process.env.THEME || 'azul', userName: 'Ana', xmasSeason: 2026, reminderEnabled: true, reminderTime: '07:00' },
  rap_daily_entries_v1: entries,
  rap_streak_info_v1: { currentStreak: 12, maxStreak: 12, lastCompletedDate: day(0), totalPrayedDays: 12 },
  rap_answered_prayers_v1: [
    { id: '3', title: 'Trabajo para Carlos', request: 'Que Carlos encontrara un trabajo estable', testimony: 'Lo llamaron de la empresa donde quería trabajar.', prayedDate: day(40), answeredDate: day(3), category: 'Trabajo' },
    { id: '2', title: 'Salud de mi mamá', request: 'Que la operación saliera bien', testimony: 'Se recuperó más rápido de lo que esperaban los médicos.', prayedDate: day(60), answeredDate: day(20), category: 'Salud' },
    { id: '1', title: 'Paz en la familia', request: 'Reconciliación con mi hermano', testimony: 'Volvimos a comer juntos el domingo.', prayedDate: day(90), answeredDate: day(45), category: 'Familia' }
  ]
};

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--lang=es-MX', '--hide-scrollbars']
});
const page = await browser.newPage();
await page.setViewport({ width: Number(process.env.W || 440), height: Number(process.env.H || 956), deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await page.evaluateOnNewDocument((now, seed) => {
  const RealDate = Date;
  const offset = now - RealDate.now();
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(RealDate.now() + offset); else super(...a); }
    static now() { return RealDate.now() + offset; }
  }
  globalThis.Date = FakeDate;
  if (!localStorage.getItem('__seeded')) {
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
    localStorage.setItem('__seeded', '1');
  }
  sessionStorage.setItem('rap_welcome_seen', '1');
  sessionStorage.setItem('rap_install_dismissed', 'true');
}, FAKE_NOW, seed);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const snap = async (name) => { await wait(1200); if (process.env.TOP) { await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); }); await wait(500); } await page.screenshot({ path: path.join(OUT, name) }); console.log('ok', name); };
const click = async (sel) => { await page.evaluate((sel) => { const el = [...document.querySelectorAll(sel)].find((e) => e.offsetParent); el.click(); }, sel); await wait(800); };

await page.goto('http://localhost:4999/index.html', { waitUntil: 'networkidle0' });
await wait(1500);
const step = process.env.ONLY;
await snap('1-devocional.png');
await click('[data-step="2"]'); await snap('2-tres-personas.png');
await click('[data-tab="bible"]').catch(async () => { const t = await page.$$eval('[data-tab]', (b) => b.map((x) => x.dataset.tab)); console.log('tabs', t); });
await snap('3-biblia.png');
const tabs = await page.$$eval('[data-tab]', (b) => [...new Set(b.filter((x) => x.offsetParent).map((x) => x.dataset.tab))]);
console.log('tabs', tabs);
for (const t of tabs) { if (t === 'today' || t === 'bible') continue; await click(`[data-tab="${t}"]`); await snap(`4-${t}.png`); }
await browser.close();
server.close();
