// Cetak docs/LAPORAN_UAS.html menjadi docs/LAPORAN_UAS.pdf (A4, 20 halaman: cover + 15 + 4 lampiran).
// Jalankan: python docs/build_laporan.py && node docs/build_laporan_pdf.mjs
import { chromium } from 'file:///C:/Users/ASUS/marriott-ai-lost-found/tests/frontend/node_modules/@playwright/test/index.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(dir, 'LAPORAN_UAS.html');
const pdfPath = path.join(dir, 'LAPORAN_UAS.pdf');
if (!fs.existsSync(htmlPath)) {
  console.error('LAPORAN_UAS.html belum ada. Jalankan dulu: python docs/build_laporan.py');
  process.exit(1);
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.emulateMedia({ media: 'print' });
// pastikan semua gambar & font selesai dimuat
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images).map((img) => (img.complete ? Promise.resolve() : new Promise((res) => { img.onload = img.onerror = res; }))));
});
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
});
// Pemeriksaan otomatis konten terpotong (di luar footer) sebelum PDF final ditulis ulang.
const overflow = await page.evaluate(() => {
  const mm = 96 / 25.4;
  const bad = [];
  document.querySelectorAll('.page').forEach((pg, idx) => {
    const pr = pg.getBoundingClientRect();
    const foot = pg.querySelector('.pfoot');
    const footTop = foot ? foot.getBoundingClientRect().top - pr.top : pg.clientHeight - 12 * mm;
    let maxBottom = 0;
    for (const el of pg.children) {
      if (el.classList.contains('pfoot')) continue;
      if (getComputedStyle(el).position === 'absolute') continue;
      const b = el.getBoundingClientRect().bottom - pr.top;
      if (b > maxBottom) maxBottom = b;
    }
    const ov = (maxBottom - (footTop - 2)) / mm;
    if (ov > 0) bad.push({ page: idx + 1, mm: Math.round(ov * 10) / 10 });
  });
  return bad;
});
if (overflow.length) {
  console.warn('PERINGATAN halaman berpotensi terpotong:', overflow.map((o) => `hal ${o.page} (+${o.mm}mm)`).join(', '));
  await browser.close();
  process.exit(2);
}
const stat = fs.statSync(pdfPath);
console.log(`PDF laporan dibuat: ${pdfPath} (${Math.round(stat.size / 1024)} KB). Semua halaman muat tanpa terpotong.`);
await browser.close();
