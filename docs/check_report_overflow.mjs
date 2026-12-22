// Pemeriksa otomatis: laporkan halaman .page yang isinya melewati batas footer (terpotong).
// Dipakai bersamaan dengan build_laporan_pdf.mjs; bisa dijalankan mandiri: node docs/check_report_overflow.mjs
import { chromium } from 'file:///C:/Users/ASUS/marriott-ai-lost-found/tests/frontend/node_modules/@playwright/test/index.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(dir, 'LAPORAN_UAS.html');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images).map((img) => (img.complete ? Promise.resolve() : new Promise((res) => { img.onload = img.onerror = res; }))));
});
const result = await page.evaluate(() => {
  const mm = 96 / 25.4;
  const out = [];
  document.querySelectorAll('.page').forEach((pg, idx) => {
    const pr = pg.getBoundingClientRect();
    const foot = pg.querySelector('.pfoot');
    const footTop = foot ? foot.getBoundingClientRect().top - pr.top : pg.clientHeight - 8 * mm;
    let maxBottom = 0;
    let culprit = '';
    for (const el of pg.children) {
      if (el.classList.contains('pfoot')) continue;
      // abaikan background dekoratif (position absolute)
      const st = getComputedStyle(el);
      if (st.position === 'absolute') continue;
      const r = el.getBoundingClientRect();
      const b = r.bottom - pr.top;
      if (b > maxBottom) { maxBottom = b; culprit = el.tagName + '.' + (el.className || '').toString().slice(0, 30); }
    }
    const overflow = maxBottom - (footTop - 2);
    out.push({ page: idx + 1, overflowMm: Math.round((overflow / mm) * 10) / 10, culprit, clientH: Math.round(pg.clientHeight / mm), scrollH: Math.round(pg.scrollHeight / mm) });
  });
  return out;
});
// Halaman cover memakai elemen dekoratif absolut (glow/grid) sehingga scrollHeight tidak relevan.
const bad = result.filter((r) => r.overflowMm > 0);
for (const r of result) console.log(`page ${String(r.page).padStart(2)}: batas konten ke footer ${(r.overflowMm + 2).toFixed(1)} mm ${r.overflowMm > 0 ? '<-- TERPOTONG oleh ' + r.culprit : ''}`);
console.log(bad.length ? `PERINGATAN: ${bad.length} halaman berpotensi terpotong: ${bad.map((b) => b.page).join(', ')}` : 'OK: semua halaman muat tanpa terpotong.');
await browser.close();
process.exit(bad.length ? 2 : 0);
