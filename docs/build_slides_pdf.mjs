// Cetak docs/SLIDES_PRESENTASI.html menjadi docs/SLIDES_PRESENTASI.pdf (16:9, 13 slide).
// Jalankan: python docs/build_slides.py && node docs/build_slides_pdf.mjs
import { chromium } from 'file:///C:/Users/ASUS/marriott-ai-lost-found/tests/frontend/node_modules/@playwright/test/index.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(dir, 'SLIDES_PRESENTASI.html');
const pdfPath = path.join(dir, 'SLIDES_PRESENTASI.pdf');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images).map((img) => (img.complete ? Promise.resolve() : new Promise((res) => { img.onload = img.onerror = res; }))));
});
await page.pdf({ path: pdfPath, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true, margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' } });
console.log(`PDF slide dibuat: ${pdfPath} (${Math.round(fs.statSync(pdfPath).size / 1024)} KB)`);
await browser.close();
