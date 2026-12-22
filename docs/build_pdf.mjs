// Cetak docs/GUIDEBOOK.html menjadi docs/GUIDEBOOK.pdf (A4, warna, dengan nomor halaman).
// Prasyarat: docs/GUIDEBOOK.html sudah dibuat (python docs/build_guidebook.py) dan dependensi tests/frontend terpasang.
// Jalankan: node docs/build_pdf.mjs
import { chromium } from 'file:///C:/Users/ASUS/marriott-ai-lost-found/tests/frontend/node_modules/@playwright/test/index.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(dir, 'GUIDEBOOK.html');
const pdfPath = path.join(dir, 'GUIDEBOOK.pdf');
if (!fs.existsSync(htmlPath)) {
  console.error('GUIDEBOOK.html belum ada. Jalankan dulu: python docs/build_guidebook.py');
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.emulateMedia({ media: 'print' });
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate:
    '<div style="width:100%;font-size:8px;color:#64748B;font-family:Segoe UI,Arial,sans-serif;padding:0 44px;display:flex;justify-content:space-between;">' +
    '<span>Marriott AI Lost &amp; Found Matching System · Guidebook (Academic Prototype)</span>' +
    '<span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>',
  margin: { top: '0mm', bottom: '15mm', left: '0mm', right: '0mm' },
});
const stat = fs.statSync(pdfPath);
console.log(`PDF dibuat: ${pdfPath} (${Math.round(stat.size / 1024)} KB)`);
await browser.close();
