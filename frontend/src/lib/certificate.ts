/**
 * Surat Tanda Kehilangan (STK) — dokumen cetak/PDF untuk dibawa tamu ke resepsionis.
 * Dibuka di tab baru berisi HTML mandiri (A4, siap cetak) lalu memicu dialog print.
 */
export interface CertificatePrintData {
  code: string;
  reportCode: string;
  itemName: string;
  itemCode?: string | null;
  propertyName?: string | null;
  issuedAt?: string | null;
  guestContact?: string | null;
  returnStatusLabel?: string | null;
  emailSentTo?: string | null;
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIssued(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function buildCertificateHtml(data: CertificatePrintData): string {
  const issued = formatIssued(data.issuedAt);
  const property = data.propertyName || '-';
  const rows: Array<[string, string]> = [
    ['Kode verifikasi', `<b class="mono" style="font-size:16px;letter-spacing:1px">${esc(data.code)}</b>`],
    ['Nama barang', `<b>${esc(data.itemName)}</b>${data.itemCode ? ` <span class="muted mono">(${esc(data.itemCode)})</span>` : ''}`],
    ['Kode laporan', `<span class="mono">${esc(data.reportCode)}</span>`],
    ['Properti', esc(property)],
    ['Disetujui pada', esc(issued)],
    ['Kontak pelapor', esc(data.guestContact || '-')],
    ...(data.returnStatusLabel ? [['Status pengembalian', esc(data.returnStatusLabel)] as [string, string]] : []),
  ];
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Surat Tanda Kehilangan ${esc(data.code)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #F4F4F4; color: #1C1C1C; font-family: Arial, Helvetica, sans-serif; }
  .toolbar { display: flex; justify-content: center; gap: 10px; padding: 16px 12px 0; }
  .toolbar button { appearance: none; border: 0; border-radius: 999px; padding: 12px 22px; font-size: 14px; font-weight: 700; cursor: pointer; background: #1C1C1C; color: #fff; }
  .toolbar button.secondary { background: #fff; color: #1C1C1C; border: 1px solid #1C1C1C; }
  .sheet { width: 210mm; min-height: 297mm; margin: 16px auto 28px; background: #fff; padding: 22mm 20mm; box-shadow: 0 12px 40px -24px rgba(28,28,28,.45); position: relative; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1C1C1C; padding-bottom: 16px; }
  .logo { display: inline-block; background: #141414; color: #fff; padding: 10px 14px; text-align: center; line-height: 1.05; font-weight: 700; letter-spacing: 3px; }
  .logo small { display: block; font-size: 10px; letter-spacing: 3px; font-weight: 500; }
  .logo strong { display: block; font-size: 19px; letter-spacing: 2.5px; margin-top: 3px; }
  .logo i { display: block; width: 26px; height: 2px; background: #FF6B4A; margin: 5px auto 0; }
  .doc-meta { text-align: right; font-size: 11px; color: #707070; letter-spacing: 1.2px; line-height: 1.7; }
  h1 { font-size: 28px; margin: 28px 0 4px; letter-spacing: -.3px; }
  .sub { margin: 0; font-size: 13px; color: #707070; }
  .lead { margin: 18px 0 20px; font-size: 14px; line-height: 1.65; color: #3D3D3D; }
  .code-box { border: 1.5px dashed #1C1C1C; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 22px; }
  .code-box span { display: block; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #707070; }
  .code-box strong { display: block; font-family: Consolas, Menlo, monospace; font-size: 34px; letter-spacing: 4px; margin-top: 6px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 10px 0; border-top: 1px solid #EBEBEB; font-size: 14px; vertical-align: top; }
  td.k { width: 34%; color: #707070; font-size: 12px; }
  .mono { font-family: Consolas, Menlo, monospace; }
  .muted { color: #707070; font-size: 12px; }
  .note { margin-top: 22px; background: #FAFAFA; border-radius: 12px; padding: 14px 16px; font-size: 13px; line-height: 1.65; color: #555; }
  .sign { display: flex; justify-content: space-between; gap: 24px; margin-top: 40px; }
  .sign div { flex: 1; border-top: 1px solid #9A9A9A; padding-top: 8px; font-size: 12px; color: #707070; text-align: center; }
  .foot { position: absolute; left: 20mm; right: 20mm; bottom: 14mm; border-top: 1px solid #EEEEEE; padding-top: 10px; font-size: 10.5px; color: #8A8A8A; line-height: 1.5; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .sheet { width: auto; min-height: 0; margin: 0; padding: 16mm 16mm 20mm; box-shadow: none; }
    @page { size: A4; margin: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <button onclick="window.print()">Cetak / Simpan PDF</button>
    <button class="secondary" onclick="window.close()">Tutup</button>
  </div>
  <main class="sheet">
    <div class="top">
      <span class="logo"><small>MARRIOTT</small><strong>BONVOY</strong><i></i></span>
      <div class="doc-meta">LOST &amp; FOUND<br>SURAT TANDA KEHILANGAN<br>DOKUMEN RESMI PROTOTIPE</div>
    </div>
    <h1>Surat Tanda Kehilangan Barang</h1>
    <p class="sub">Bukti kepemilikan terverifikasi untuk pengambilan barang di resepsionis.</p>
    <p class="lead">Dengan ini dinyatakan bahwa klaim atas barang temuan berikut telah <b>diperiksa dan disetujui</b> oleh petugas hotel. Tunjukkan surat ini — dicetak atau ditampilkan di ponsel — beserta identitas resmi (KTP/paspor) kepada resepsionis. Resepsionis akan mencocokkan kode verifikasi di bawah dengan data klaim pada sistem sebelum menyerahkan barang.</p>
    <div class="code-box">
      <span>KODE VERIFIKASI</span>
      <strong>${esc(data.code)}</strong>
    </div>
    <table>
      ${rows.map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${v}</td></tr>`).join('\n      ')}
    </table>
    <div class="note">
      <b>Cara mengambil barang:</b><br>
      1. Datang ke resepsionis <b>${esc(property)}</b> pada jam layanan.<br>
      2. Tunjukkan surat ini atau sebutkan kode <b class="mono">${esc(data.code)}</b>.<br>
      3. Tunjukkan identitas resmi (KTP/paspor). Petugas mencocokkan kode dengan data klaim sebelum menyerahkan barang.
    </div>
    <div class="sign">
      <div>Petugas Resepsionis<br>(Nama, tanda tangan &amp; tanggal)</div>
      <div>Pemilik Barang<br>(Nama, tanda tangan &amp; tanggal)</div>
    </div>
    <div class="foot">Dokumen ini dibuat otomatis oleh prototipe akademik Marriott Bonvoy AI Lost &amp; Found Matching System dan bukan merupakan dokumen resmi Marriott International. Keabsahan kode diverifikasi melalui sistem hotel.</div>
  </main>
  <script>
    window.addEventListener('load', function () {
      window.setTimeout(function () { try { window.print(); } catch (e) {} }, 400);
    });
  </script>
</body>
</html>`;
}

/** Buka surat di tab baru. Mengembalikan false bila pop-up diblokir browser. */
export function openCertificatePrint(data: CertificatePrintData): boolean {
  const win = window.open('', '_blank', 'width=920,height=1120');
  if (!win) return false;
  win.document.open();
  win.document.write(buildCertificateHtml(data));
  win.document.close();
  win.focus();
  return true;
}
