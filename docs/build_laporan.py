"""Generator Laporan Proyek UAS (PDF 15 halaman + cover + lampiran) -> docs/LAPORAN_UAS.html.

Struktur: Cover (tidak dihitung) + 5 halaman laporan + 10 halaman screenshot & penjelasan
+ Lampiran (log coding agent, tabel pengujian, daftar pustaka).
Jalankan: python docs/build_laporan.py  lalu  node docs/build_laporan_pdf.mjs
"""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "LAPORAN_UAS.html"

CSS = """
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:#dfe5ec;font-family:'Segoe UI',system-ui,-apple-system,Arial,sans-serif;color:#1F2937;font-size:9.4pt;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;background:#fff;position:relative;overflow:hidden;padding:12mm 14mm 14mm;page-break-after:always;margin:0 auto}
.page:last-child{page-break-after:auto}
.pfoot{position:absolute;left:14mm;right:14mm;bottom:5.5mm;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #E2E8F0;padding-top:1.8mm;font-size:7pt;color:#64748B}
.page.dense{font-size:8.25pt;line-height:1.4;padding:10.5mm 13mm 12mm}
.page.dense .pfoot{left:13mm;right:13mm;bottom:5mm;font-size:6.6pt}
.page.dense h2.sec{font-size:15.2pt;margin-bottom:.8mm}
.page.dense .goldline{margin:.8mm 0 2mm;width:18mm}
.page.dense h3{font-size:9pt;margin:2mm .0 .7mm}
.page.dense h4{font-size:8.2pt;margin:1.4mm 0 .5mm}
.page.dense p{margin-bottom:1.05mm}
.page.dense ul,.page.dense ol{margin-bottom:1.2mm}
.page.dense li{margin-bottom:.35mm}
.page.dense .lead{font-size:8.6pt}
.page.dense table.tbl{font-size:7.05pt;margin:.6mm 0 1.6mm}
.page.dense table.tbl th{padding:.95mm 1.4mm;font-size:6.5pt}
.page.dense table.tbl td{padding:.9mm 1.4mm}
.page.dense .callout{font-size:7.5pt;padding:1.6mm 2.4mm;margin:1.2mm 0 1.6mm}
.page.dense .flow{margin:1mm 0 1.8mm;gap:1.2mm}
.page.dense .fbox{font-size:6.55pt;padding:1.35mm 1.6mm;line-height:1.3}
.page.dense .fbox b{font-size:6.9pt}
.page.dense .farrow{font-size:8.5pt}
.page.dense .num-list li{font-size:7.85pt;margin-bottom:.65mm}
.page.dense .num-list li::before{width:4mm;height:4mm;font-size:6.3pt}
.page.dense .code{font-size:6.7pt;padding:.15mm 1mm}
.page.dense .io{padding:1.6mm 2.1mm}
.page.dense .io p,.page.dense .io li{font-size:7.35pt;margin-bottom:.45mm}
.page.dense .io h5{font-size:6.8pt;margin-bottom:.6mm}
.page.dense .navybox{padding:2.2mm 2.8mm}
.page.dense .navybox p{font-size:7.7pt}
.page.dense .texttiny{font-size:6.8pt}
.pfoot b{color:#14263D;letter-spacing:.04em}
.kicker{font-size:7.2pt;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#9E7C45;margin:0 0 1mm}
h2.sec{font-family:Georgia,'Times New Roman',serif;font-size:18.5pt;color:#14263D;margin:0 0 1.2mm;line-height:1.12}
h3{font-size:10.2pt;color:#14263D;margin:3mm 0 1mm;display:flex;align-items:center;gap:1.6mm}
h3::before{content:"";width:2.6mm;height:2.6mm;border-radius:50%;background:linear-gradient(135deg,#D5BB85,#9E7C45);display:inline-block;flex:none}
h4{font-size:9pt;color:#223755;margin:2.2mm 0 .8mm}
p{margin:0 0 1.6mm}
ul,ol{margin:0 0 1.8mm;padding-left:4.6mm}
li{margin:0 0 .7mm}
.lead{font-size:9.6pt;color:#334155}
.goldline{height:2.5px;width:22mm;border-radius:2px;background:linear-gradient(90deg,#B9975B,#E6D5B3);margin:1.6mm 0 3mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:2.6mm}
.callout{background:#FBF7EE;border-left:3px solid #B9975B;border-radius:0 2mm 2mm 0;padding:2.2mm 3mm;font-size:8.6pt;color:#4A3B1F;margin:2mm 0 2.4mm}
.callout b{color:#14263D}
.navybox{background:linear-gradient(135deg,#0C1828,#14263D 60%,#223755);color:#fff;border-radius:2.6mm;padding:3.2mm 3.8mm;position:relative;overflow:hidden}
.navybox h4,.navybox b{color:#F3D9A4}
.navybox p,.navybox li{color:#DCE5F0}
table.tbl{width:100%;border-collapse:collapse;font-size:8pt;margin:1mm 0 2.4mm}
table.tbl th{background:#14263D;color:#fff;text-align:left;padding:1.4mm 1.8mm;font-size:7.4pt;text-transform:uppercase;letter-spacing:.04em;font-weight:600}
table.tbl td{border-bottom:1px solid #E2E8F0;padding:1.35mm 1.8mm;vertical-align:top}
table.tbl tr:nth-child(even) td{background:#F8FAFC}
.tag{display:inline-block;padding:.5mm 2mm;border-radius:9mm;font-size:6.8pt;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:#EAF2FB;color:#14263D}
.tag.gold{background:#F3ECDC;color:#7E6136}
.tag.green{background:#DCFCE7;color:#166534}
.tag.red{background:#FEE2E2;color:#991B1B}
.tag.cyan{background:#CFFAFE;color:#155E75}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:2.4mm;margin:1.6mm 0 2.6mm}
.kpi{border:1px solid #E2E8F0;border-radius:2.2mm;padding:2.4mm;background:#fff;box-shadow:0 1mm 3mm rgba(20,38,61,.06)}
.kpi .n{font-family:Georgia,serif;font-size:16pt;color:#14263D;font-weight:700;line-height:1}
.kpi .l{font-size:7.2pt;color:#64748B;text-transform:uppercase;letter-spacing:.08em;margin-top:.8mm;font-weight:600}
.kpi .d{font-size:7.6pt;color:#334155;margin-top:.8mm}
.flow{display:flex;gap:1.5mm;align-items:stretch;margin:1.6mm 0 2.6mm}
.fbox{flex:1;border:1px solid #D8E0EA;border-radius:2.2mm;padding:1.9mm 2.1mm;background:#F8FAFC;font-size:7.5pt;line-height:1.36}
.fbox b{display:block;color:#14263D;font-size:7.9pt;margin-bottom:.5mm}
.fbox.gold{border-color:#D5BB85;background:#FBF7EE}
.fbox.red{border-color:#FECACA;background:#FEF2F2}
.fbox.dark{background:#14263D;color:#DCE5F0;border-color:#14263D}
.fbox.dark b{color:#F3D9A4}
.farrow{align-self:center;color:#B9975B;font-weight:800;font-size:10pt;flex:none}
.cover{background:linear-gradient(135deg,#0C1828 0%,#14263D 52%,#223755 100%);color:#fff;padding:20mm 18mm 14mm;display:flex;flex-direction:column}
.cover .glow{position:absolute;right:-30mm;top:-30mm;width:110mm;height:110mm;border-radius:50%;background:radial-gradient(circle,rgba(213,187,133,.45),transparent 65%)}
.cover .glow2{position:absolute;left:-30mm;bottom:-30mm;width:100mm;height:100mm;border-radius:50%;background:radial-gradient(circle,rgba(56,189,248,.34),transparent 65%)}
.cover .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(148,197,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(148,197,255,.06) 1px,transparent 1px);background-size:12mm 12mm}
.cover .in{position:relative;display:flex;flex-direction:column;height:100%}
.cover h1{font-family:Georgia,'Times New Roman',serif;font-size:31pt;line-height:1.08;font-weight:600;margin:44mm 0 4mm;max-width:165mm}
.cover h1 em{color:#F3D9A4;font-style:italic}
.cover .sub{font-size:11pt;color:#DCE5F0;max-width:150mm;line-height:1.55}
.cover .rule{height:3px;width:34mm;background:linear-gradient(90deg,#B9975B,#F3D9A4);border-radius:2px;margin:7mm 0}
.cover .meta{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:3mm 8mm;font-size:9pt;color:#DCE5F0;border-top:1px solid rgba(255,255,255,.16);padding-top:5mm}
.cover .meta span{display:block;font-size:7pt;letter-spacing:.16em;text-transform:uppercase;color:#D5BB85;font-weight:700;margin-bottom:.8mm}
.cover .disc{margin-top:5mm;font-size:7.2pt;color:#9DB0C9;line-height:1.5}
.toc{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 6mm;font-size:8.1pt;margin-top:1mm}
.toc div{display:flex;gap:1.6mm;align-items:baseline;border-bottom:1px dotted #CBD5E1;padding:.7mm 0}
.toc b{color:#9E7C45;font-size:7.6pt;flex:none;min-width:5mm}
.shot{width:100%;display:block;border:1px solid #CBD5E1;border-radius:2.2mm;box-shadow:0 2mm 5mm rgba(20,38,61,.14)}
.shot.wide{width:100%}
.shotgrid{display:grid;grid-template-columns:1fr 1fr;gap:3.4mm;align-items:start}
.cap{font-size:7.2pt;color:#64748B;margin-top:.9mm;text-align:center}
.shot-card{border:1px solid #E2E8F0;border-radius:2.6mm;padding:2.2mm;background:#F8FAFC}
.shot-card .lab{font-size:7pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#9E7C45;margin-bottom:1.2mm}
.sect-meta{display:flex;flex-wrap:wrap;gap:1.6mm;margin:0 0 2.6mm}
.mini{font-size:8.2pt;line-height:1.45}
.mini h4{margin:1.4mm 0 .6mm}
.num-list{counter-reset:st;list-style:none;padding:0;margin:0 0 1.8mm}
.num-list li{counter-increment:st;display:flex;gap:2mm;margin-bottom:1mm;font-size:8.6pt}
.num-list li::before{content:counter(st);flex:none;width:4.6mm;height:4.6mm;border-radius:50%;background:#14263D;color:#F3D9A4;font-size:7pt;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:.4mm}
.io-grid{display:grid;grid-template-columns:1fr 1fr;gap:2.6mm;margin:1.6mm 0 2mm}
.io{border:1px solid #E2E8F0;border-radius:2.2mm;padding:2.2mm 2.6mm;background:#fff}
.io h5{margin:0 0 1mm;font-size:7.6pt;letter-spacing:.1em;text-transform:uppercase;color:#9E7C45}
.io p,.io li{font-size:8pt;margin:0 0 .6mm}
.code{font-family:Consolas,'Courier New',monospace;font-size:7.8pt;background:#0C1828;color:#DCE5F0;border-radius:2mm;padding:2.2mm 2.8mm;line-height:1.45}
.code b{color:#F3D9A4}
.hr{height:1px;background:#E2E8F0;margin:2.4mm 0}
.end{display:flex;align-items:center;justify-content:space-between;margin-top:2mm;font-size:7.2pt;color:#94A3B8}
"""

def page(inner: str, foot: str, label: str, cls: str = "") -> str:
    return f"""<section class="page {cls}">{inner}
  <div class="pfoot"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System — Laporan Proyek UAS AI dalam Bisnis</span><b>{foot} · {label}</b></div>
</section>"""


def shot_section(title: str, meta: list[tuple[str, str]], body: str) -> str:
    tags = "".join(f'<span class="tag {t}">{x}</span>' for t, x in meta)
    return f'<p class="kicker">Bagian 2 · Aplikasi — Screenshot &amp; Penjelasan</p><h2 class="sec">{title}</h2><div class="goldline"></div><div class="sect-meta">{tags}</div>{body}'


def shot_card(lab: str, img: str, cap: str) -> str:
    return f'<div class="shot-card"><div class="lab">{lab}</div><img class="shot" src="laporan-assets/{img}" alt=""><div class="cap">{cap}</div></div>'


# --------------------------------------------------------------------------- COVER
cover = """
<section class="page cover">
  <div class="grid"></div><div class="glow"></div><div class="glow2"></div>
  <div class="in">
    <img src="../frontend/public/images/marriott-wordmark-gold.svg" alt="Marriott Bonvoy" style="height:13mm;width:auto;align-self:flex-start">
    <div style="font:700 7.6pt 'Segoe UI';letter-spacing:.42em;text-transform:uppercase;color:#D5BB85;margin-top:1.6mm">Bonvoy · Lost &amp; Found AI Matching</div>
    <h1>Laporan Proyek UAS<br><em>AI Lost &amp; Found Matching System</em></h1>
    <div class="rule"></div>
    <p class="sub">Membangun sistem informasi Lost &amp; Found lintas properti berbasis Computer Vision (CLIP) dan Natural Language Processing multibahasa untuk Marriott International bersama AI coding agent.</p>
    <div class="meta">
      <div><span>Mata Kuliah</span>AI dalam Bisnis — Ujian Akhir Semester (Proyek Individu)</div>
      <div><span>Jenis Sistem</span>Opsi A — Sistem Informasi dengan Fitur AI</div>
      <div><span>Perusahaan Studi Kasus</span>Marriott International, Inc. (Marriott Bonvoy)</div>
      <div><span>Disusun Oleh</span>Chintya Maharani</div>
      <div><span>Teknologi</span>React · TypeScript · Tailwind · Flask · Supabase · CLIP · Sentence Transformers</div>
      <div><span>Tanggal</span>22 Desember 2026</div>
    </div>
    <p class="disc">Prototipe akademik yang dikembangkan secara independen bersama AI coding agent (OpenCode + DeepSeek V4.1 Flash). Bukan sistem resmi Marriott International; seluruh data properti, pengguna, dan transaksi adalah data simulasi/dummy. Logo Marriott digunakan dari Wikimedia Commons hanya untuk keperluan demonstrasi akademik.</p>
  </div>
</section>
"""

# --------------------------------------------------------------------------- PAGE 1
p1 = page("""
<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">1. Pendahuluan: Profil Perusahaan, Masalah Bisnis, dan Tujuan</h2>
<div class="goldline"></div>
<h3>Profil singkat Marriott International</h3>
<p class="lead">Marriott International, Inc. (NASDAQ: MAR) adalah perusahaan perhotelan multinasional yang berkantor pusat di Bethesda, Maryland, Amerika Serikat. Pada akhir tahun fiskal 2025, portofolio Marriott mencakup <b>9.805 properti dengan 1.779.936 kamar di 145 negara dan teritori</b>; program loyalitas <b>Marriott Bonvoy</b> memiliki hampir <b>271 juta anggota</b>; pendapatan tahunan mencapai <b>US$26,2 miliar</b> dengan laba bersih sekitar <b>US$2,6 miliar</b> [1][2]. Marriott mengelola portofolio melalui model manajemen dan waralaba — memiliki atau menyewa kurang dari 1% properti — sehingga operasi layanan tamu berjalan terdesentralisasi di ribuan hotel, namun harus terasa sebagai satu identitas layanan global.</p>

<h3>Proses bisnis yang dipilih: penanganan barang hilang &amp; temuan (Lost &amp; Found)</h3>
<p>Setiap hari tamu dapat meninggalkan barang pribadi di kamar, lobi, restoran, atau area rekreasi. Di sisi lain, housekeeping menemukan barang tertinggal dan menyimpannya di ruang Lost &amp; Found properti. Proses bisnis ini menyentuh langsung <b>kepercayaan tamu</b> dan oleh karena itu dipilih sebagai fokus studi kasus karena memiliki intensitas tinggi (barang kecil bernilai emosional/ekonomi), tersebar di banyak properti, dan sangat bergantung pada komunikasi lintas bahasa.</p>

<h3>Masalah bisnis</h3>
<div class="two" style="gap:3mm">
  <div>
    <ul>
      <li><b>Pencocokan manual.</b> Petugas harus membandingkan laporan tamu dengan tumpukan catatan/ foto barang temuan satu per satu; lambat dan tidak konsisten.</li>
      <li><b>Hambatan bahasa.</b> Tamu menulis deskripsi dalam bahasa Indonesia, petugas memakai bahasa Inggris; padanan kata (mis. “jam tangan” vs “wristwatch”) tidak tertangkap pencarian kata kunci biasa.</li>
      <li><b>Barang mirip.</b> Dua tas ransel hitam dengan merek berbeda mudah tertukar bila hanya mengandalkan kemiripan sekilas.</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><b>Lintas properti.</b> Tamu kehilangan barang di Bali, namun barang tertinggal di properti lain (Jakarta/Singapore/Tokyo) dan tidak ada mekanisme pencarian terpusat.</li>
      <li><b>Tidak ada transparansi.</b> Tamu tidak tahu status laporan/klaimnya dan harus menelepon berulang kali.</li>
      <li><b>Klaim tanpa bukti baku &amp; risiko salah serah.</b> Verifikasi kepemilikan tidak terdokumentasi; tidak ada jejak audit maupun pelacakan pengembalian.</li>
    </ul>
  </div>
</div>

<h3>Dampak masalah terhadap bisnis</h3>
<table class="tbl">
  <tr><th style="width:24%">Aspek</th><th>Dampak saat ini (as-is)</th><th style="width:30%">Sumber / asumsi</th></tr>
  <tr><td>Kecepatan pencarian</td><td>Waktu pencarian item diperkirakan <b>30 menit</b> per kasus karena pencarian manual lintas catatan/foto.</td><td>Baseline perencanaan PRD [3]</td></tr>
  <tr><td>Kecepatan pencocokan</td><td>Matching manual ±<b>20 menit</b>; barang sering sudah dipindahkan/dikembalikan sebelum sempat dicocokkan.</td><td>Baseline perencanaan PRD [3]</td></tr>
  <tr><td>Respons awal</td><td>Respons pertama ke tamu ±<b>60 menit</b> (laporan baru diproses saat jam kerja).</td><td>Baseline perencanaan PRD [3]</td></tr>
  <tr><td>Kepuasan &amp; biaya</td><td>Komplain berulang, telepon ke CS, serta biaya penyimpanan barang tak terklaim meningkat seiring volume laporan (±20 laporan/hari).</td><td>Asumsi simulasi UAS</td></tr>
</table>
<div class="callout"><b>Inti masalah:</b> proses Lost &amp; Found saat ini <b>manual, terpisah per properti, dan tidak transparan</b> — padahal barang temuan dan laporan tamu dapat berada di lokasi, bahasa, bahkan negara yang berbeda. Diperlukan sistem terpusat yang mencocokkan foto dan deskripsi secara cerdas namun tetap menempatkan verifikasi manusia sebagai pengambil keputusan.</div>

<h3>Tujuan aplikasi</h3>
<ul>
  <li>Membangun aplikasi web multi-role (Guest, Housekeeping, Admin, Global Manager) untuk melaporkan sekaligus <b>mencari barang hilang</b> dengan AI matching foto dan teks lintas properti.</li>
  <li>Mempercepat pencocokan melalui <b>CLIP</b> (visual) dan <b>multilingual Sentence Transformers</b> (semantik lintas bahasa) dengan skor gabungan yang dapat dijelaskan dan dievaluasi.</li>
  <li>Menyediakan alur klaim &amp; pengembalian yang singkat, terlacak, dan aman: verifikasi petugas, notifikasi in-app, jejak audit, serta perlindungan data tamu.</li>
  <li>Menjaga kesederhanaan (MVP): fokus pada lapor–cari–klaim–kembalikan tanpa dashboard yang tidak diperlukan pengguna.</li>
</ul>
<p style="font-size:7.6pt;color:#64748B;margin-top:1mm"><b>Ruang lingkup:</b> prototipe akademik dengan 6 properti simulasi di 4 negara (Bali, Jakarta, Singapore, Tokyo, Sydney, London), 10 laporan kehilangan &amp; 9 barang temuan awal, 4 role pengguna, serta integrasi nyata Supabase Auth, PostgreSQL, dan Storage privat. Di luar lingkup: integrasi PMS Marriott, data tamu nyata, dan pembayaran/pengiriman lintas negara otomatis.</p>
""", "Halaman 1", "dari 15", "dense")

# --------------------------------------------------------------------------- PAGE 2
p2 = page("""
<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">2. Analisis Proses Bisnis dan Kebutuhan Sistem</h2>
<div class="goldline"></div>
<h3>Proses as-is (sebelum aplikasi)</h3>
<div class="flow">
  <div class="fbox red"><b>1. Tamu lapor</b>Telepon/verbal ke properti; data dicatat manual, sering tidak lengkap.</div><div class="farrow">→</div>
  <div class="fbox red"><b>2. Catatan terpisah</b>Buku/spreadsheet per properti; foto tersebar di ponsel petugas.</div><div class="farrow">→</div>
  <div class="fbox red"><b>3. Cari manual</b>Petugas membandingkan foto &amp; deskripsi satu per satu.</div><div class="farrow">→</div>
  <div class="fbox red"><b>4. Klaim longgar</b>Tamu menghubungi properti; bukti kepemilikan tidak terekam.</div><div class="farrow">→</div>
  <div class="fbox red"><b>5. Pengembalian</b>Tanpa status tracking &amp; tanpa notifikasi; audit sulit.</div>
</div>
<h3>Proses to-be (setelah aplikasi)</h3>
<div class="flow">
  <div class="fbox gold"><b>1. Lapor / Cari</b>Guest mengisi wizard 3 langkah + foto <i>atau</i> memilih dari katalog barang temuan (terisi otomatis).</div><div class="farrow">→</div>
  <div class="fbox gold"><b>2. AI matching</b>CLIP + multilingual Sentence Transformers menghitung skor lintas properti; top-6 kandidat disimpan.</div><div class="farrow">→</div>
  <div class="fbox gold"><b>3. Guest klaim</b>Tombol <i>Submit claim</i> muncul di kartu kandidat; tamu menulis bukti identifikasi.</div><div class="farrow">→</div>
  <div class="fbox gold"><b>4. Admin verifikasi</b>Admin menilai bukti, <i>Approve</i> (langsung Ready for Collection / Shipped) atau <i>Reject</i> + alasan.</div><div class="farrow">→</div>
  <div class="fbox dark"><b>5. Selesai &amp; terlacak</b>Tamu menerima notifikasi di setiap tahap; <i>Returned to Guest</i> otomatis menutup kasus.</div>
</div>

<h3>Role pengguna &amp; hak akses</h3>
<table class="tbl">
  <tr><th style="width:16%">Role</th><th style="width:20%">Halaman utama</th><th>Tanggung jawab &amp; batas akses</th></tr>
  <tr><td><b>Guest</b></td><td>/guest/reports</td><td>Daftar/login, lapor barang hilang + foto, cari barang temuan, lihat kandidat AI &amp; skor, ajukan klaim, lacak pengembalian. Hanya melihat data miliknya sendiri (RLS).</td></tr>
  <tr><td><b>Housekeeping</b></td><td>/hk/found</td><td>Mencatat barang temuan (foto wajib, lokasi penyimpanan), memperbarui lokasi &amp; status penyimpanan (<i>stored</i>/<i>unclaimed</i>) pada propertinya.</td></tr>
  <tr><td><b>Admin</b></td><td>/admin/matches</td><td>Meninjau kandidat AI, memverifikasi/menolak klaim, memproses pengembalian, mengelola barang temuan &amp; laporan pada properti yang ditugaskan.</td></tr>
  <tr><td><b>Global Manager</b></td><td>/gm/properties</td><td>Mengelola data properti serta role &amp; penugasan properti staf; akses lintas properti sesuai least privilege.</td></tr>
</table>

<h3>Daftar fitur utama</h3>
<div class="two" style="gap:4mm">
  <div>
    <h4>Fitur AI (Opsi A)</h4>
    <ul>
      <li><b>AI-1 Visual matching</b> — CLIP image embedding untuk foto laporan vs foto barang temuan.</li>
      <li><b>AI-2 Semantic text matching</b> — multilingual Sentence Transformers untuk deskripsi lintas bahasa.</li>
      <li><b>AI-3 Combined scoring</b> — <span class="code" style="padding:.3mm 1mm">0,6×visual + 0,4×teks</span>; kategori High ≥ 85, Medium 65–84,99, Low &lt; 65; top-6 kandidat lintas properti + cache embedding.</li>
      <li><b>AI-4 Evaluasi berlabel</b> — Precision@5, Recall@5, Top-1 Accuracy, False Match Rate.</li>
    </ul>
  </div>
  <div>
    <h4>Fitur sistem informasi</h4>
    <ul>
      <li>Autentikasi Supabase (register, login, logout, reset password) + RBAC &amp; RLS.</li>
      <li>Pelaporan kehilangan (wizard 3 langkah + validasi + unggah foto privat ≤ 5 MB).</li>
      <li>Pencatatan barang temuan oleh housekeeping + prefill laporan dari katalog.</li>
      <li>Klaim &amp; verifikasi, pengembalian satu langkah, notifikasi in-app (12 jenis), audit log.</li>
      <li>Manajemen properti &amp; pengguna oleh Global Manager; desain responsif mobile–desktop.</li>
    </ul>
  </div>
</div>

<h3>User story utama</h3>
<table class="tbl">
  <tr><th style="width:14%">Sebagai</th><th>Saya ingin…</th><th style="width:32%">Manfaat / kriteria terima</th></tr>
  <tr><td>Guest</td><td>melaporkan barang hilang dengan foto &amp; deskripsi, lalu langsung melihat kandidat termirip</td><td>Laporan tersimpan dengan kode <span class="code" style="padding:.2mm .8mm">LST-YYYY-NNNN</span>; kandidat muncul &lt; 30 detik dengan skor visual, teks, gabungan</td></tr>
  <tr><td>Guest</td><td>mencari barang temuan yang tersedia dan membuat laporan sekali klik darinya</td><td>Katalog menampilkan foto, kategori, properti; wizard terisi otomatis; klaim tetap diverifikasi petugas</td></tr>
  <tr><td>Housekeeping</td><td>mencatat barang temuan dengan foto dan lokasi penyimpanan</td><td>Kode <span class="code" style="padding:.2mm .8mm">FND-YYYY-NNNN</span>; embedding dihitung saat upload; foto privat</td></tr>
  <tr><td>Admin</td><td>memverifikasi klaim dengan bukti tamu lalu langsung menetapkan status pengembalian</td><td>Satu keputusan approve menghasilkan return record (Ready for Collection/Shipped) + notifikasi</td></tr>
  <tr><td>Global Manager</td><td>mengelola properti dan penugasan role staf</td><td>Perubahan role/properti tercatat audit log; guest tidak dapat mengubah role sendiri</td></tr>
</table>
<p style="font-size:7.6pt;color:#64748B;margin-top:1mm"><b>Kebutuhan data:</b> tabel <span class="code" style="padding:.2mm .8mm">properties, profiles, lost_reports, found_items, match_results, claims, return_records, notifications, audit_logs</span> + cache <span class="code" style="padding:.2mm .8mm">item_embeddings</span>; bucket privat <span class="code" style="padding:.2mm .8mm">lost-item-images</span> &amp; <span class="code" style="padding:.2mm .8mm">found-item-images</span>; enum role &amp; status konsisten dengan PRD.</p>
""", "Halaman 2", "dari 15", "dense")

# --------------------------------------------------------------------------- PAGE 3
p3 = page("""
<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">3. Perancangan Sistem dan Desain Fitur AI</h2>
<div class="goldline"></div>
<h3>Arsitektur aplikasi</h3>
<div class="flow">
  <div class="fbox dark"><b>React SPA</b>Vite + TypeScript + Tailwind + Lucide; halaman per role, wizard, katalog, kartu kandidat AI, notifikasi real-time.</div><div class="farrow">⇄</div>
  <div class="fbox gold"><b>Flask REST API</b>40+ endpoint; verifikasi JWT Supabase; otorisasi role + properti; validasi input &amp; file; audit &amp; notifikasi.</div><div class="farrow">⇄</div>
  <div class="fbox"><b>Supabase PostgreSQL</b>9 tabel + cache embedding; RLS aktif; trigger kode otomatis &amp; proteksi role; pooler IPv4.</div>
</div>
<div class="flow">
  <div class="fbox"><b>Supabase Auth</b>Email/password, JWT access token, sesi dikelola supabase-js di frontend dan diverifikasi ulang di backend.</div><div class="farrow">⇄</div>
  <div class="fbox"><b>Supabase Storage (private)</b>Bucket <i>lost-item-images</i> &amp; <i>found-item-images</i>; akses via signed URL setelah otorisasi; RLS folder per user/properti.</div><div class="farrow">⇄</div>
  <div class="fbox gold"><b>AI Matching Service</b>Python Flask :8001; CLIP ViT-B/32 + multilingual MiniLM; cosine similarity + skor gabungan; CPU.</div>
</div>

<h3>Desain database (ERD ringkas)</h3>
<table class="tbl">
  <tr><th style="width:20%">Entitas</th><th style="width:38%">Kolom kunci</th><th>Relasi &amp; aturan</th></tr>
  <tr><td><b>properties</b></td><td>id, property_code (unik), property_name, country, city, timezone</td><td>1—N profiles, lost_reports, found_items</td></tr>
  <tr><td><b>profiles</b></td><td>id → auth.users, full_name, email, phone, role, property_id</td><td>role ∈ guest/housekeeping/admin/global_manager; trigger anti-eskalasi</td></tr>
  <tr><td><b>lost_reports</b></td><td>id, report_code (LST-YYYY-NNNN), guest_id, property_id, item_name, category, description, color, brand, lost_date, image_url, contact_information, status</td><td>N—1 profiles &amp; properties; 1—N match_results &amp; claims</td></tr>
  <tr><td><b>found_items</b></td><td>id, item_code (FND-YYYY-NNNN), recorded_by, property_id, …, found_location, storage_location, image_url, status</td><td>N—1 profiles &amp; properties; 1—N match_results</td></tr>
  <tr><td><b>match_results</b></td><td>id, lost_report_id, found_item_id, visual_similarity, text_similarity, combined_similarity, match_level, review_status, reviewed_by</td><td>UNIQUE(lost_report_id, found_item_id); numeric 0–100; cascade delete</td></tr>
  <tr><td><b>claims → return_records</b></td><td>claims: lost_report_id, found_item_id, guest_id, verification_details, status, reviewed_by, review_notes, reviewed_at · returns: claim_id, return_method, return_status, tracking_number, returned_at</td><td>1 klaim aktif per laporan; 1 return record per klaim; enum status sesuai PRD</td></tr>
  <tr><td><b>notifications / audit_logs / item_embeddings</b></td><td>notifications(user_id, title, message, type, related_report_id, is_read) · audit_logs(user_id, action, table_name, record_id, details) · item_embeddings(lost_report_id/found_item_id, image_embedding, text_embedding, sha256)</td><td>Notifikasi &amp; audit ditulis backend tepercaya; cache embedding hanya backend (RLS tanpa policy)</td></tr>
</table>

<h3>Desain fitur AI (Opsi A) — input, output, model, data</h3>
<div class="two">
  <div class="io-grid" style="grid-template-columns:1fr;margin-top:0">
    <div class="io"><h5>Input</h5><p>Foto barang (JPEG/PNG/WEBP ≤ 5 MB) dan deskripsi teks: <i>item_name + category + color + brand + description</i> — bahasa Indonesia atau Inggris. Kandidat: seluruh barang temuan berstatus <i>stored/matched/claim_pending</i> dari semua properti.</p></div>
    <div class="io"><h5>Model &amp; metode</h5><p><b>Visual:</b> CLIP <span class="code" style="padding:.1mm .8mm">openai/clip-vit-base-patch32</span> → embedding foto 512-d ternormalisasi L2. <b>Teks:</b> <span class="code" style="padding:.1mm .8mm">paraphrase-multilingual-MiniLM-L12-v2</span> → embedding 384-d. Kemiripan <b>cosine similarity</b> dikonversi ke skala 0–100.</p></div>
    <div class="io"><h5>Skor gabungan &amp; kategori</h5><p class="code" style="margin:.6mm 0">Combined = 0,6 × visual + 0,4 × teks<br>High ≥ 85 · Medium 65–84,99 · Low &lt; 65</p><p>Jika foto tidak tersedia, bobot dinormalisasi ke modalitas yang ada. Kandidat diurutkan menurun; maksimal <b>6 teratas</b> disimpan ke <span class="code" style="padding:.1mm .8mm">match_results</span>. Bobot &amp; ambang dapat dikonfigurasi lewat <span class="code" style="padding:.1mm .8mm">.env</span> / payload API.</p></div>
  </div>
  <div>
    <div class="io"><h5>Output</h5><p>Untuk tiap kandidat: <span class="code" style="padding:.1mm .8mm">visual_similarity</span>, <span class="code" style="padding:.1mm .8mm">text_similarity</span>, <span class="code" style="padding:.1mm .8mm">combined_similarity</span>, <span class="code" style="padding:.1mm .8mm">match_level</span> (high/medium/low), status review; ditampilkan sebagai kartu kandidat dengan ring skor, foto, properti/kota/negara, serta tombol klaim. <b>AI hanya merekomendasikan</b>; verifikasi kepemilikan oleh Admin.</p></div>
    <div class="io"><h5>Sumber data &amp; etika</h5><p>Data transaksi 100% dummy/simulasi (nama, email <span class="code" style="padding:.1mm .8mm">@marriott-demo.test</span>, properti fiktif). Foto demo dari Unsplash/Wikimedia Commons untuk akademik. Tidak ada data pribadi tamu nyata. Model <i>zero-shot pretrained</i> tanpa fine-tuning sehingga tidak ada kebocoran data latih.</p></div>
    <div class="io"><h5>Evaluasi</h5><p>Dataset berlabel 10 laporan × 9 barang = <b>90 pasangan</b> (8 relevan, 82 non-relevan termasuk <i>hard negative</i> dua tas hitam). Metrik: Precision@5, Recall@5, Top-1 Accuracy, False Match Rate @medium/@high — hasil di halaman 5 &amp; Lampiran B.</p></div>
  </div>
</div>
<div class="callout"><b>Keamanan rancangan:</b> RLS aktif di seluruh tabel; Guest hanya mengakses data sendiri; staf dibatasi properti; trigger database menolak perubahan <i>role/property_id/email</i> oleh pemilik akun; bucket privat + signed URL berumur 10 menit; validasi MIME, ukuran, dan isi gambar dengan Pillow; service role key tidak pernah dikirim ke browser; setiap aksi penting masuk audit log.</div>
""", "Halaman 3", "dari 15", "dense")

# --------------------------------------------------------------------------- PAGE 4
p4 = page("""
<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">4. Implementasi dengan AI Coding Agent</h2>
<div class="goldline"></div>
<h3>Tools yang digunakan</h3>
<table class="tbl">
  <tr><th style="width:24%">Kategori</th><th>Tools / teknologi</th></tr>
  <tr><td>AI coding agent</td><td><b>OpenCode</b> (agen terminal interaktif) dengan model <b>DeepSeek V4.1 Flash</b>; sumber spesifikasi: PRD v2.0 PDF &amp; Soal UAS</td></tr>
  <tr><td>Backend &amp; AI</td><td>Python 3.12, Flask 3, psycopg 3 (pool), PyTorch 2.16 CPU, Transformers 5.27, Sentence-Transformers 6.3, Pillow, pytest</td></tr>
  <tr><td>Frontend</td><td>React 18, Vite 5, TypeScript, Tailwind CSS 3, Lucide Icons, React Router, supabase-js</td></tr>
  <tr><td>Data &amp; infra</td><td>Supabase PostgreSQL 17 (pooler), Supabase Auth, Supabase Storage privat, Git; Playwright (uji Chrome nyata)</td></tr>
</table>

<h3>Alur kerja pengembangan (bertahap, teruji di tiap fase)</h3>
<ol class="num-list">
  <li><b>Fase 1 — Audit read-only:</b> membaca PRD, mengaudit Supabase via pooler (skema, RLS, Storage) tanpa mengubah data; menemukan 3 masalah kritis (eskalasi role via update profil, grant DML hilang, policy foto guest salah) lalu menyusun rencana migrasi.</li>
  <li><b>Fase 2 — Perbaikan database:</b> 7 migrasi aditif (<span class="code" style="padding:.1mm .8mm">001</span> grant, <span class="code" style="padding:.1mm .8mm">002</span> trigger anti-eskalasi, <span class="code" style="padding:.1mm .8mm">003–004</span> policy storage, <span class="code" style="padding:.1mm .8mm">005</span> cache embedding, <span class="code" style="padding:.1mm .8mm">006–007</span> akses foto guest).</li>
  <li><b>Fase 3 — Backend &amp; AI:</b> REST API modular (blueprint per domain), AI service CLIP + MiniLM, cache embedding saat upload, skrip seed end-to-end 6 properti &amp; 15 akun demo.</li>
  <li><b>Fase 4 — Frontend:</b> dibangun lengkap lalu <b>disederhanakan menjadi MVP</b> atas arahan pengguna: menghapus dashboard/analytics/Recharts, fokus pada lapor–cari–klaim–kembalikan; ditambah katalog barang temuan &amp; desain futuristik.</li>
  <li><b>Fase 5 — Pengujian &amp; perbaikan:</b> 32 pytest (unit + RLS/Storage), 19 skenario Playwright (4 role + responsive), evaluasi AI berlabel; setiap bug diperbaiki lalu diuji ulang.</li>
  <li><b>Fase 6 — Dokumentasi:</b> README, guidebook (MD/HTML/PDF), laporan 15 halaman, slide presentasi, log coding agent.</li>
</ol>

<h3>Contoh prompt penting &amp; hasilnya</h3>
<table class="tbl">
  <tr><th style="width:44%">Prompt (ringkas, verbatim)</th><th>Hasil / keputusan agen</th></tr>
  <tr><td>“Mulai dengan PHASE 1: Audit seluruh project dan database… Jangan langsung melakukan perubahan database atau deployment sebelum audit selesai.”</td><td>Agen tidak mengubah DB; menghasilkan <i>docs/PHASE1_AUDIT.md</i> + temuan F-01..F-10 dan rencana migrasi yang menunggu persetujuan.</td></tr>
  <tr><td>“buat websitenya lebih ringan… fokus ke mvp nya yaitu sistem mencari barang hilang… jangan isikan dashboard di user”</td><td>Menghapus 6 halaman dashboard/analytics, route langsung ke halaman tugas, bundle 1.016 kB → ±586 kB, gambar 4,9 MB → 1,4 MB, menambah skeleton loading.</td></tr>
  <tr><td>“tolong benerin ini pas ngetik ga bisa langsung 1 kalimat… cek agar semua sistem berjalan lancar”</td><td>Agen mendiagnosis effect <span class="code" style="padding:.1mm .8mm">Modal</span> memanggil <span class="code" style="padding:.1mm .8mm">focus()</span> tiap render; memperbaiki dengan <span class="code" style="padding:.1mm .8mm">onCloseRef</span> + menambah regression test <span class="code" style="padding:.1mm .8mm">pressSequentially</span>, lalu mengaudit log backend dan memperkuat pool DB.</td></tr>
  <tr><td>“maksimalkan fiturnya, persingkat semua tahapan, elevate desainnya agar lebih futuristic elegant dan luxury…”</td><td>Menambah katalog barang temuan + prefill wizard, satu klik approve klaim langsung menetapkan status pengembalian, partikel/marquee/orbit/ikon beranimasi.</td></tr>
</table>

<h3>Kendala nyata dan solusinya</h3>
<table class="tbl">
  <tr><th style="width:30%">Kendala</th><th>Akar masalah</th><th style="width:30%">Solusi</th></tr>
  <tr><td>Semua endpoint POST 405</td><td><span class="code" style="padding:.1mm .8mm">register_blueprint(url_prefix="/api")</span> menimpa prefix blueprint</td><td>Gabungkan prefix <span class="code" style="padding:.1mm .8mm">"/api" + bp.url_prefix</span></td></tr>
  <tr><td>AI matching 500</td><td>ID kandidat bertipe <span class="code" style="padding:.1mm .8mm">uuid.UUID</span> tidak bisa diserialisasi JSON</td><td>Konversi <span class="code" style="padding:.1mm .8mm">str(id)</span> sebelum dikirim ke AI service</td></tr>
  <tr><td>Login kadang menggantung</td><td><span class="code" style="padding:.1mm .8mm">getSession()</span> dipanggil di dalam callback auth → deadlock <span class="code" style="padding:.1mm .8mm">navigator.locks</span></td><td>Token provider membaca <span class="code" style="padding:.1mm .8mm">sessionRef</span>; pemuatan profil ditunda keluar callback</td></tr>
  <tr><td>Input modal lepas fokus tiap ketikan</td><td>Effect <span class="code" style="padding:.1mm .8mm">Modal</span> bergantung pada <span class="code" style="padding:.1mm .8mm">onClose</span> (fungsi baru tiap render) → <span class="code" style="padding:.1mm .8mm">focus()</span> berulang</td><td><span class="code" style="padding:.1mm .8mm">onCloseRef</span> + dependency <span class="code" style="padding:.1mm .8mm">[open]</span>; regression test mengetik satu kalimat penuh</td></tr>
  <tr><td>Modal terpotong saat halaman di-scroll</td><td>Wrapper halaman beranimasi menyisakan <span class="code" style="padding:.1mm .8mm">transform</span> → containing block untuk <span class="code" style="padding:.1mm .8mm">position:fixed</span></td><td>Ganti ke animasi tanpa transform menetap + reset scroll overlay</td></tr>
  <tr><td><span class="code" style="padding:.1mm .8mm">/api/me</span> sesekali 500</td><td>Pooler menutup koneksi pool yang idle terlalu lama</td><td><span class="code" style="padding:.1mm .8mm">max_idle=90s</span>, <span class="code" style="padding:.1mm .8mm">max_lifetime=900s</span>, retry baca satu kali</td></tr>
  <tr><td>Foto guest tidak tampil di kandidat</td><td>Policy Storage hanya untuk staf/GM</td><td>Migrasi 006 (guest lihat foto kandidat match) &amp; 007 (foto barang tersedia di katalog)</td></tr>
  <tr><td>Latensi DB 5–10 detik</td><td>Round-trip ke pooler region <span class="code" style="padding:.1mm .8mm">eu-west-1</span> ±0,8 dtk/query</td><td>Batch signed URL, prefetch embedding, batch upsert, skeleton; catat region untuk produksi</td></tr>
</table>
<p style="font-size:7.6pt;color:#64748B;margin-top:.6mm"><b>Struktur repo:</b> <span class="code" style="padding:.1mm .8mm">frontend/</span> · <span class="code" style="padding:.1mm .8mm">backend/</span> (app/routes, services, middleware, utils, scripts) · <span class="code" style="padding:.1mm .8mm">ai-service/</span> (models, matching, evaluation) · <span class="code" style="padding:.1mm .8mm">supabase/migrations</span> · <span class="code" style="padding:.1mm .8mm">tests/</span> (backend, security, frontend) · <span class="code" style="padding:.1mm .8mm">docs/</span> · <span class="code" style="padding:.1mm .8mm">.opencode/skills</span>. Riwayat Git berisi 14+ commit bertahap (audit → fitur → redesign → perbaikan bug → logo → dokumentasi).</p>
""", "Halaman 4", "dari 15", "dense")

# --------------------------------------------------------------------------- PAGE 5
p5 = page("""
<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">5. Dampak Bisnis, Evaluasi, Risiko &amp; Kesimpulan</h2>
<div class="goldline"></div>
<h3>Indikator dampak bisnis (KPI) sebelum vs sesudah</h3>
<table class="tbl">
  <tr><th>KPI</th><th style="width:13%">Sebelum</th><th style="width:14%">Sesudah</th><th>Dasar perhitungan / bukti</th></tr>
  <tr><td>Waktu pencarian item</td><td>30 menit</td><td><b>≤ 10 menit</b></td><td>Target PRD [3]; sistem menampilkan top-6 kandidat + skor otomatis &amp; katalog barang temuan dapat dicari tamu 24/7 tanpa menunggu petugas.</td></tr>
  <tr><td>Waktu pencocokan</td><td>20 menit</td><td><b>≤ 5 menit</b></td><td>AI matching terukur 12–19 detik (termasuk embedding CLIP CPU &amp; latensi DB); sisanya verifikasi manusia atas kandidat teratas.</td></tr>
  <tr><td>Respons awal ke tamu</td><td>60 menit</td><td><b>≤ 15 menit</b></td><td>Notifikasi in-app otomatis segera saat laporan dibuat, kandidat ditemukan, dan klaim diproses (tanpa menunggu jam kerja untuk umpan balik awal).</td></tr>
  <tr><td>Laporan tertangani per hari</td><td>20</td><td><b>30</b></td><td>Target PRD [3]; input mandiri via wizard &amp; katalog mengurangi beban pencatatan manual petugas.</td></tr>
  <tr><td>Langkah admin per klaim</td><td>Verifikasi + 4–5 update status</td><td><b>1 keputusan + 1 update</b></td><td>Approve klaim langsung menetapkan <i>Ready for Collection</i>/<i>Shipped</i>; <i>Returned to Guest</i> otomatis menutup kasus.</td></tr>
  <tr><td>Akurasi rekomendasi AI</td><td>—</td><td><b>Top-1 100% · Recall@5 100%</b></td><td>Evaluasi dataset berlabel 90 pasangan (8 relevan, 82 non-relevan) — lihat tabel evaluasi di bawah.</td></tr>
  <tr><td>False match rate</td><td>—</td><td><b>0% @high · 1,22% @medium</b></td><td>1 dari 82 pasangan non-relevan memperoleh skor ≥ 65; tidak ada yang ≥ 85; verifikasi manusia tetap menjadi pengaman akhir.</td></tr>
  <tr><td>Bug &amp; keamanan</td><td>3 temuan kritis (audit)</td><td><b>0 temuan terbuka</b></td><td>51 pengujian otomatis lulus (32 pytest + 19 Playwright); 7 migrasi keamanan diterapkan; RLS &amp; Storage diuji positif/negatif.</td></tr>
</table>

<h3>Evaluasi fitur AI (dataset berlabel)</h3>
<div class="two">
  <table class="tbl" style="margin-bottom:0">
    <tr><th>Metrik</th><th style="width:26%">Nilai</th></tr>
    <tr><td>Precision@5</td><td><b>0,16</b> (maks 0,20 karena 1 item relevan/query)</td></tr>
    <tr><td>Recall@5</td><td><b>1,00</b></td></tr>
    <tr><td>Top-1 Accuracy</td><td><b>1,00</b> (8/8 laporan ber-ground-truth)</td></tr>
    <tr><td>False Match Rate @medium (≥65)</td><td><b>1,22%</b> (1/82)</td></tr>
    <tr><td>False Match Rate @high (≥85)</td><td><b>0,00%</b></td></tr>
    <tr><td>Ukuran dataset</td><td>10 laporan × 9 kandidat = 90 pasangan; 8 relevan</td></tr>
  </table>
  <div class="navybox">
    <h4>Contoh hasil nyata (laporan “Jam tangan silver”)</h4>
    <p style="margin-bottom:1.2mm">Input: foto jam tangan + deskripsi Indonesia <i>“Jam tangan analog silver dengan tali kulit coklat, ada goresan halus di kaca.”</i></p>
    <p style="margin-bottom:0">Kandidat teratas: <b>Silver wristwatch (FND-2026-0016)</b> di Bali — visual <b>73,4%</b>, teks <b>89,4%</b>, gabungan <b>79,8% (Medium Match)</b>; kandidat relevan lain (aviator sunglasses) hanya 57,0% (Low). Petugas menyetujui kandidat → tamu klaim → pengembalian terlacak.</p>
  </div>
</div>

<h3>Risiko, etika, dan privasi</h3>
<div class="two">
  <div>
    <ul>
      <li><b>Privasi data:</b> seluruh data adalah dummy; Guest hanya melihat laporan/klaim/notifikasi miliknya (RLS), staf per properti, GM least privilege; foto di bucket privat + signed URL sementara; kontak tamu tidak ditampilkan ke guest lain.</li>
      <li><b>False match / salah serah:</b> AI tidak pernah memindahkan kepemilikan; klaim wajib bukti identifikasi dan disetujui Admin manusia; FMR@high 0% dan FMR@medium 1,22% menjadi indikator pengaman.</li>
      <li><b>Bias &amp; keterbatasan model:</b> dataset evaluasi kecil (90 pasangan) dan foto demo stok; model zero-shot dapat keliru pada barang sangat mirip — perlu evaluasi lebih besar sebelum operasional.</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><b>Keamanan:</b> trigger database mencegah guest menaikkan role/properti; service role/secret hanya di <span class="code" style="padding:.1mm .8mm">.env</span> (gitignored); validasi MIME/ukuran/isi file; audit log setiap aksi penting.</li>
      <li><b>Ketergantungan infrastruktur:</b> latensi pooler Supabase region <span class="code" style="padding:.1mm .8mm">eu-west-1</span> membuat halaman lokal 5–10 detik; SMTP bawaan Supabase membatasi email konfirmasi. Mitigasi: deploy backend/AI di region sama, SMTP kustom.</li>
      <li><b>Merek &amp; akademik:</b> logo Marriott Bonvoy dari Wikimedia Commons hanya untuk demo akademik; tersedia disclaimer bukan sistem resmi di aplikasi &amp; laporan.</li>
    </ul>
  </div>
</div>

<h3>Kesimpulan &amp; saran pengembangan</h3>
<p>Aplikasi <b>Marriott Bonvoy AI Lost &amp; Found Matching System</b> berhasil menyelesaikan masalah bisnis pencarian barang hilang lintas properti melalui kombinasi computer vision (CLIP) dan NLP multibahasa yang <b>benar-benar berjalan</b> (bukan simulasi), dievaluasi dengan metrik jelas, serta dilengkapi alur klaim–pengembalian yang singkat, aman, dan terlacak. Desain MVP yang fokus (tanpa dashboard berlebih) membuat aplikasi ringan (±586 kB JS) dan mudah digunakan tamu maupun petugas. <b>Saran pengembangan:</b> (1) deploy backend &amp; AI service di region yang sama dengan database untuk memenuhi target NFR ≤ 3 detik; (2) SMTP kustom/nonaktifkan konfirmasi email untuk produksi; (3) OCR nomor seri/nota, kategori otomatis, dan rekomendasi proaktif; (4) memperbesar dataset evaluasi &amp; menambah *hard negative*; (5) PWA/mobile &amp; notifikasi push/WhatsApp; (6) integrasi PMS properti.</p>

<h3>Pemetaan terhadap rubrik penilaian UAS</h3>
<table class="tbl">
  <tr><th>Komponen (bobot)</th><th>Bukti pada proyek ini</th></tr>
  <tr><td>Analisis masalah bisnis (15%)</td><td>Profil Marriott FY2025 [1][2], masalah spesifik + dampak terukur, baseline PRD [3] — halaman 1.</td></tr>
  <tr><td>Kebutuhan &amp; perancangan (15%)</td><td>As-is/to-be, user story, ERD 9+1 tabel, arsitektur, desain AI input/output/model/evaluasi — halaman 2–3 &amp; Lampiran B.</td></tr>
  <tr><td>Fungsionalitas aplikasi (25%)</td><td>4 role berfungsi, alur lapor→AI→klaim→kembalikan tuntas, 19 E2E + 32 pytest lulus, 0 temuan keamanan terbuka — halaman 6–15, Lampiran B.</td></tr>
  <tr><td>Fitur AI / kelengkapan (15%)</td><td>CLIP + multilingual ST, cosine &amp; skor gabungan, cache embedding, evaluasi P@5/R@5/Top-1/FMR — halaman 3, 5, 10.</td></tr>
  <tr><td>Pemanfaatan coding agent (10%)</td><td>Tools, alur kerja, contoh prompt, kendala &amp; solusi — halaman 4 &amp; Lampiran A (log lengkap).</td></tr>
  <tr><td>Dampak bisnis &amp; KPI (10%)</td><td>KPI sebelum/sesudah dengan dasar perhitungan &amp; data evaluasi — halaman 5.</td></tr>
  <tr><td>Presentasi &amp; demo (10%)</td><td>Slide presentasi <span class="code" style="padding:.1mm .8mm">docs/SLIDES_PRESENTASI.pdf</span>, aplikasi dapat dijalankan lokal/di-deploy, guidebook per role.</td></tr>
</table>
""", "Halaman 5", "dari 15", "dense")

# --------------------------------------------------------------------------- SCREENSHOT PAGES 6-15
p6 = page(shot_section("6. Landing Page &amp; Halaman Login", [("cyan", "Publik"), ("gold", "Fitur: identitas &amp; akses")], f"""
<div class="shotgrid">
  {shot_card("Screenshot 1 — Landing Page (/)", "01-landing.jpg", "Hero berfoto resort, badge AI Matching Engine · Online, ticker kapabilitas AI, CTA lapor &amp; sign in.")}
  {shot_card("Screenshot 2 — Login (/login)", "02-login.jpg", "Latar hotel, kartu kaca, dan tombol demo akun satu klik untuk 4 role.")}
</div>
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini">
    <h4>Fungsi halaman</h4>
    <p>Landing memperkenalkan alur inti <b>Lapor → Dicocokkan AI → Diambil kembali</b>, menampilkan 6 properti simulasi serta tautan lapor/masuk. Halaman login mengautentikasi pengguna lewat Supabase Auth lalu mengarahkan sesuai role; tombol demo (Global Manager, Property Admin, Housekeeping, Guest) mempercepat presentasi.</p>
    <h4>Cara penggunaan</h4>
    <ul><li>Klik <b>Report a lost item</b> → registrasi akun Guest baru.</li><li>Klik <b>Sign in</b> → masukkan email/password atau pilih tombol demo; sesi disimpan aman dan token divalidasi backend.</li><li><b>Forgot password</b> tersedia untuk pemulihan akun.</li></ul>
  </div>
  <div class="mini">
    <h4>Kaitan dengan masalah bisnis</h4>
    <p>Masalah as-is: tamu tidak tahu harus melapor ke mana dan proses hanya berjalan saat jam kerja. Landing + registrasi mandiri memberi <b>kanal lapor 24/7</b> yang konsisten di semua properti, sementara login multi-role memastikan hanya pihak berwenang yang mengakses data operasional.</p>
    <div class="callout" style="margin-top:2mm"><b>Desain:</b> nuansa luxury hospitality (navy–gold) dengan aksen futuristik (HUD grid, aurora, orbit ring, partikel) dan lockup logo Marriott Bonvoy, tetap ringan karena CSS murni.</div>
  </div>
</div>
"""), "Halaman 6", "dari 15")

p7 = page(shot_section("7. Guest — My Lost Reports", [("cyan", "Role: Guest"), ("gold", "Halaman: /guest/reports")], f"""
{shot_card("Screenshot 3 — Daftar laporan kehilangan milik tamu", "03-guest-reports.jpg", "Hero ringkas, pencarian & filter status, tabel laporan dengan jumlah kandidat AI dan status terkini.")}
<div class="three" style="margin-top:3mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Halaman utama Guest setelah login: merangkum laporan kehilangan miliknya, kode laporan (<span class="code" style="padding:.1mm .8mm">LST-2026-xxxx</span>), properti, tanggal hilang, jumlah &amp; skor kandidat AI, serta status (<i>Submitted, Match found, Claim pending, Resolved, Closed</i>).</p></div>
  <div class="mini"><h4>Cara penggunaan</h4><ol style="padding-left:4mm"><li>Ketik nama barang/kode di kolom pencarian atau pilih filter status.</li><li>Klik <b>Details</b> untuk membuka laporan, kandidat AI, dan tombol klaim.</li><li>Tombol <b>Report a lost item</b> membuka wizard laporan baru.</li></ol></div>
  <div class="mini"><h4>Kaitan masalah bisnis</h4><p>As-is: tamu menelepon berulang untuk menanyakan status. Halaman ini memberi <b>transparansi status</b> dan riwayat lengkap — mengurangi beban CS serta mempercepat respons awal.</p></div>
</div>
<div class="callout" style="margin-top:1mm"><b>Status yang terlihat:</b> <span class="tag green">Resolved</span> untuk laporan yang klaimnya disetujui (mis. Jam tangan silver), <span class="tag gold">Match found</span> untuk laporan dengan kandidat, <span class="tag">Submitted</span> untuk laporan baru yang belum cocok kuat. Data yang tampil hanya milik akun yang login (dijamin RLS).</div>
"""), "Halaman 7", "dari 15")

p8 = page(shot_section("8. Guest — Search Found Items (Katalog Barang Temuan)", [("cyan", "Role: Guest"), ("gold", "Halaman: /guest/search · API /found-catalog")], f"""
{shot_card("Screenshot 4 — Katalog barang temuan tersedia", "04-guest-catalog.jpg", "Kartu berfoto dengan kategori, status, properti/kota/negara, tanggal ditemukan, dan tombol klaim-lapor sekali klik.")}
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini">
    <h4>Fungsi halaman</h4>
    <p>Memungkinkan tamu <b>mencari sendiri barang hilangnya</b> di antara barang temuan yang masih tersedia (<i>stored/matched</i>) dari seluruh properti — bukan sekadar menunggu hasil AI. Pencarian mencakup nama, kategori, warna, merek, deskripsi, kota, dan nama properti.</p>
    <h4>Cara penggunaan</h4>
    <ol class="num-list" style="margin-top:1mm"><li>Masukkan kata kunci (mis. “wallet”, “umbrella”, “Bali”) dan/atau pilih kategori.</li><li>Amati foto serta detail pada kartu.</li><li>Jika cocok, klik <b>“Ini barang saya — buat laporan”</b>.</li></ol>
  </div>
  <div class="mini">
    <h4>Kaitan dengan masalah bisnis &amp; keamanan</h4>
    <p>Menjawab masalah <b>pencarian lintas properti</b> dan <b>respons lambat</b>: tamu dapat menemukan barangnya kapan pun tanpa menunggu petugas. Endpoint hanya mengembalikan data aman — tanpa nama perekam, tanpa lokasi penyimpanan internal, tanpa data tamu lain; barang yang sudah dikembalikan tidak ditampilkan. Foto barang tersedia ditampilkan lewat signed URL setelah otorisasi (migrasi 007).</p>
    <div class="callout" style="margin-top:2mm"><b>Alur tercepat:</b> Katalog → tombol lapor → wizard terisi otomatis → AI mencocokkan → Admin verifikasi klaim → barang kembali. Tahap pencatatan laporan manual tamu dipangkas hampir seluruhnya.</div>
  </div>
</div>
"""), "Halaman 8", "dari 15")

p9 = page(shot_section("9. Guest — Wizard Lapor Barang Hilang (Terisi Otomatis dari Katalog)", [("cyan", "Role: Guest"), ("gold", "Halaman: /guest/new?from=&lt;id&gt;")], f"""
{shot_card("Screenshot 5 — Langkah 1 wizard dengan banner prefill dari barang temuan", "05-guest-wizard.jpg", "Indikator 3 langkah (Item details → Where & when → Photo &amp; contact), banner prefill, form terisi, live summary &amp; panel “What happens next”.")}
<div class="three" style="margin-top:3mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Wizard 3 langkah: <b>(1) Item details</b> (nama, kategori, warna, merek, deskripsi), <b>(2) Where &amp; when</b> (tanggal, properti, lokasi), <b>(3) Photo &amp; contact</b> (foto opsional maks 5 MB + kontak). Bila dibuka dari katalog, field langkah 1 &amp; properti terisi otomatis.</p></div>
  <div class="mini"><h4>Cara penggunaan</h4><ol style="padding-left:4mm"><li>Periksa data prefill, klik <b>Continue</b>.</li><li>Lengkapi tanggal &amp; lokasi kehilangan → <b>Continue</b>.</li><li>Tambahkan foto (disarankan) &amp; kontak → <b>Submit report &amp; run AI matching</b>.</li><li>Sistem menyimpan laporan, mengunggah foto privat, menjalankan AI, lalu membuka halaman kandidat.</li></ol></div>
  <div class="mini"><h4>Kaitan masalah bisnis</h4><p>Validasi per langkah mengurangi laporan tidak lengkap; prefill dari katalog memangkas waktu input; penjelasan “What happens next” mengurangi kebingungan tamu tentang proses AI &amp; verifikasi manusia.</p></div>
</div>
<div class="callout" style="margin-top:.6mm"><b>Bukti teknis:</b> validasi klien + server (tanggal tidak boleh masa depan, panjang minimal, format email/telepon, MIME &amp; ukuran gambar), laporan mendapat kode unik dari trigger PostgreSQL, dan embedding foto+teks dihitung saat unggah sebagai cache agar pencocokan cepat.</div>
"""), "Halaman 9", "dari 15")

p10 = page(shot_section("10. Fitur AI — Halaman Kandidat dengan Skor Visual, Teks &amp; Gabungan", [("gold", "Fitur AI (Opsi A)"), ("cyan", "Role: Guest / Admin")], f"""
{shot_card("Screenshot 6 — Detail laporan “Jam tangan silver” + kandidat AI (contoh input &amp; output nyata)", "06-guest-ai-detail.jpg", "Kartu kandidat: foto barang temuan, properti/kota, ring skor gabungan, bar visual (CLIP) &amp; teks (multilingual), badge level &amp; status.")}
<div class="io-grid" style="margin-top:2.6mm">
  <div class="io"><h5>Contoh Input (nyata dari data uji)</h5>
    <p><b>Laporan:</b> “Jam tangan silver” — <i>“Jam tangan analog silver dengan tali kulit coklat, ada goresan halus di kaca.”</i> (Indonesia, + foto)</p>
    <p><b>Kandidat:</b> 9 barang temuan lintas properti (Bali, Jakarta, Singapore, Tokyo, Sydney, London).</p></div>
  <div class="io"><h5>Contoh Output (nyata)</h5>
    <p><b>Top-1: Silver wristwatch (FND-2026-0016)</b>, Bali — Visual <b>73,4%</b> · Teks <b>89,4%</b> · Combined <b>79,8% → Medium Match</b> (0,6×73,4 + 0,4×89,4 = 79,8).</p>
    <p>Kandidat lain: Aviator sunglasses 57,0% (Low, ditolak petugas) — menunjukkan pemisahan jelas antara kandidat relevan dan tidak.</p></div>
</div>
<div class="two" style="gap:4mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Menampilkan hasil AI Matching secara explainable: pengguna melihat <i>mengapa</i> sebuah barang direkomendasikan (skor visual, teks, gabungan), foto, properti, status, serta tombol <b>Submit claim</b> untuk kandidat yang belum ditolak. Hero memuat foto &amp; deskripsi barang hilang (input).</p></div>
  <div class="mini"><h4>Kaitan dengan masalah bisnis &amp; peran manusia</h4><p>Mengatasi pencocokan manual (20 menit → detik) dan hambatan bahasa (deskripsi Indonesia cocok dengan deskripsi Inggris 89,4%). AI hanya memberi rekomendasi — keputusan kepemilikan tetap oleh Admin melalui verifikasi klaim (human-in-the-loop).</p></div>
</div>
"""), "Halaman 10", "dari 15")

p11 = page(shot_section("11. Guest — Klaim &amp; Pelacakan Pengembalian", [("cyan", "Role: Guest"), ("gold", "Halaman: /guest/claims")], f"""
<div class="shotgrid">
  {shot_card("Screenshot 7 — Tab My claims", "07-guest-claims.jpg", "Status klaim, bukti verifikasi tamu, catatan petugas, properti &amp; waktu review.")}
  {shot_card("Screenshot 8 — Tab Return tracking", "08-guest-returns.jpg", "Timeline visual pengembalian: Claim Approved → Ready for Collection / Shipped → Returned to Guest.")}
</div>
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Dua tab: <b>My claims</b> menampilkan seluruh klaim (Pending Verification / Claim Approved / Claim Rejected) beserta detail identifikasi yang dikirim tamu dan catatan petugas. <b>Return tracking</b> menampilkan progres pengembalian langkah demi langkah, nomor resi (bila dikirim), dan instruksi pengambilan di properti saat status <i>Ready for Collection</i>.</p></div>
  <div class="mini"><h4>Cara penggunaan &amp; kaitan masalah bisnis</h4><p>Setelah mengirim klaim, tamu otomatis diarahkan ke halaman ini. Setiap perubahan status dari Admin memicu notifikasi in-app (lonceng di kanan atas). Ini menggantikan telepon berulang ke hotel: tamu melihat <b>status klaim dan posisi barang secara real-time</b>, sementara Admin memiliki jejak audit lengkap.</p><div class="callout" style="margin-top:1.6mm"><b>Alur ringkas:</b> Submit claim → Admin Approve (langsung Ready for Collection / Shipped) atau Reject + alasan → tamu menerima notifikasi → Returned to Guest otomatis menutup kasus.</div></div>
</div>
"""), "Halaman 11", "dari 15")

p12 = page(shot_section("12. Housekeeping — Mencatat Barang Temuan", [("cyan", "Role: Housekeeping"), ("gold", "Halaman: /hk/found")], f"""
<div class="shotgrid">
  {shot_card("Screenshot 9 — Found items (properti Bali)", "09-housekeeping-found.jpg", "Daftar barang temuan properti: foto, kode FND, kategori, lokasi penyimpanan, jumlah kandidat &amp; status.")}
  {shot_card("Screenshot 10 — Modal Record a found item", "10-housekeeping-modal.jpg", "Form lengkap dengan validasi dan unggah foto wajib; pencatatan langsung memicu embedding AI.")}
</div>
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Housekeeping mencatat setiap barang temuan: nama, kategori, tanggal ditemukan, warna/merek, lokasi temuan, <b>lokasi penyimpanan</b> (mis. Lost &amp; Found Room B-01), deskripsi, dan <b>foto (wajib)</b>. Sistem membuat kode unik <span class="code" style="padding:.1mm .8mm">FND-YYYY-NNNN</span>, mengunggah foto ke bucket privat, dan menghitung <b>embedding AI</b> (CLIP + teks) saat itu juga.</p></div>
  <div class="mini"><h4>Cara penggunaan &amp; batas kewenangan</h4><p>Klik <b>Record Found Item</b> → isi form → <b>Save found item</b>. Tombol <b>View</b> menampilkan detail; <b>Update</b> mengubah lokasi penyimpanan dan status penyimpanan (<i>stored</i>/<i>unclaimed</i>). Housekeeping dibatasi pada propertinya sendiri dan tidak dapat mengubah status setelah barang diproses Admin.</p><p><b>Kaitan masalah bisnis:</b> data barang temuan menjadi terstruktur dan siap dicocokkan AI lintas properti — menggantikan buku catatan manual yang terpisah-pisah.</p></div>
</div>
"""), "Halaman 12", "dari 15")

p13 = page(shot_section("13. Admin — Antrean Peninjauan Kandidat AI", [("cyan", "Role: Admin properti / Global Manager"), ("gold", "Halaman: /admin/matches")], f"""
{shot_card("Screenshot 11 — AI matching results", "11-admin-matches.jpg", "Tabel kandidat: laporan → barang temuan, rute properti (badge Cross-property), skor visual/teks/gabungan, status review, aksi Approve/Reject.")}
<div class="three" style="margin-top:3mm">
  <div class="mini"><h4>Fungsi halaman</h4><p>Antrean kerja Admin: seluruh kandidat AI untuk laporan atau barang temuan di propertinya, dengan filter level (high/medium/low), status review, pencarian, dan kolom skor untuk menilai kualitas rekomendasi model.</p></div>
  <div class="mini"><h4>Cara penggunaan</h4><ol style="padding-left:4mm"><li>Urutkan perhatian pada kandidat <i>Pending review</i>.</li><li>Buka <b>Report</b> untuk melihat foto laporan, deskripsi, dan kandidat lain.</li><li>Klik <b>Approve</b> bila cocok (tamu dapat klaim; barang → <i>matched</i>) atau <b>Reject</b> bila tidak (mis. dua tas hitam berbeda merek).</li></ol></div>
  <div class="mini"><h4>Kaitan masalah bisnis</h4><p>Menggantikan pemeriksaan manual bertahap dengan daftar kandidat terurut skor — Admin fokus pada verifikasi keputusan, bukan mencari-cari data. Ini juga titik kontrol <b>human-in-the-loop</b> atas rekomendasi AI.</p></div>
</div>
<div class="callout" style="margin-top:.4mm"><b>Isolasi properti:</b> Admin Bali hanya melihat kandidat yang laporannya atau barang temuannya berada di properti Bali; Admin properti lain tidak dapat meninjau/mengubahnya (diuji pada security test &amp; E2E).</div>
"""), "Halaman 13", "dari 15")

p14 = page(shot_section("14. Admin — Verifikasi Klaim &amp; Pemrosesan Pengembalian", [("cyan", "Role: Admin properti barang ditemukan"), ("gold", "Halaman: /admin/claims · /admin/returns")], f"""
<div class="shotgrid">
  {shot_card("Screenshot 12 — Modal Claim verification (klaim pending laptop)", "12-admin-claim-modal.jpg", "Detail barang temuan, bukti identifikasi tamu, pilihan approve/reject, quick-fill catatan, status pengembalian langsung.")}
  {shot_card("Screenshot 13 — Modal Return processing", "13-admin-return-modal.jpg", "Ringkasan pengembalian, pilihan status berikutnya yang diizinkan, nomor resi, catatan, dan riwayat.")}
</div>
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini"><h4>Fungsi &amp; cara penggunaan — Claims</h4><p>Admin membuka klaim berstatus <i>Pending Verification</i>, membaca <b>Guest verification details</b> (mis. “Laptop Lenovo hitam 14 inci dengan stiker bundaran di tutupnya, charger USB-C …”), lalu memilih <b>Approve claim</b> atau <b>Reject claim</b> (alasan wajib). Pada persetujuan, Admin memilih metode (pickup/shipping) dan <b>status pengembalian langsung</b>: <i>Ready for Collection (default)</i>, <i>Shipped (+ resi)</i>, <i>Preparing</i>, atau <i>Claim Approved</i>. Tombol <b>Quick fill</b> mempercepat penulisan catatan.</p></div>
  <div class="mini"><h4>Fungsi &amp; kaitan masalah bisnis — Returns</h4><p>Halaman <b>Returns</b> dipakai bila status belum final: Admin memperbarui status sesuai transisi yang diizinkan (<i>Preparing → Ready for Collection/Shipped → Returned to Guest</i>). Menandai <b>Returned to Guest</b> otomatis menutup kasus. Setiap langkah mengirim notifikasi ke tamu dan tercatat di audit log. <b>Dampak:</b> keputusan klaim + pengembalian selesai dalam satu alur singkat, bukti kepemilikan terdokumentasi, dan risiko salah serah ditekan.</p></div>
</div>
"""), "Halaman 14", "dari 15")

p15 = page(shot_section("15. Global Manager — Manajemen Properti &amp; Penugasan Role", [("cyan", "Role: Global Manager"), ("gold", "Halaman: /gm/properties · /gm/users")], f"""
<div class="shotgrid">
  {shot_card("Screenshot 14 — Property management", "14-gm-properties.jpg", "Daftar properti berfoto: nama, alamat, kode, kota/negara, zona waktu; aksi Edit/Delete dan tombol Add property.")}
  {shot_card("Screenshot 15 — Users &amp; role assignments", "15-gm-users.jpg", "Daftar pengguna dengan filter role/properti; modal Manage untuk menetapkan role &amp; properti.")}
</div>
<div class="two" style="margin-top:3mm;gap:4mm">
  <div class="mini"><h4>Fungsi halaman</h4><p><b>Properties:</b> menambah/mengubah/menghapus properti dalam cakupan prototipe; penghapusan ditolak otomatis bila masih ada pengguna, laporan, atau barang temuan (integritas relasional). <b>Users &amp; Roles:</b> menetapkan role (Guest/Housekeeping/Admin/Global Manager) dan properti; Housekeeping/Admin wajib memiliki properti. Perubahan role tidak pernah dapat dilakukan lewat pendaftaran publik maupun oleh Guest sendiri (trigger database + RLS).</p></div>
  <div class="mini"><h4>Cara penggunaan &amp; kaitan masalah bisnis</h4><ol style="padding-left:4mm"><li>Buat properti terlebih dahulu, lalu tugaskan minimal satu Admin per properti yang memiliki barang temuan.</li><li>Gunakan <b>Manage</b> pada pengguna untuk mengubah role/properti; perubahan tercatat di audit log dan berlaku pada permintaan berikutnya.</li></ol><p><b>Kaitan:</b> jaringan properti dan akun staf yang rapi adalah prasyarat agar pencarian lintas properti dan pembagian kewenangan berjalan aman sesuai kebijakan Marriott (least privilege).</p></div>
</div>
"""), "Halaman 15", "dari 15")

# --------------------------------------------------------------------------- APPENDIX A (2 pages)
appA1 = page("""
<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran A — Log Coding Agent (1/2): Prompt Penting &amp; Hasil</h2>
<div class="goldline"></div>
<p class="lead">Aplikasi dikembangkan bersama <b>OpenCode</b> (agen coding terminal) dengan model <b>DeepSeek V4.1 Flash</b>. Log lengkap tersedia di <span class="code" style="padding:.1mm .8mm">docs/AGENT_CODING_LOG.md</span>; berikut ringkasan bukti proses yang jujur: prompt penting, hasil, kendala, dan perbaikan.</p>
<table class="tbl">
  <tr><th style="width:5%">#</th><th style="width:36%">Prompt / arahan (ringkas)</th><th>Hasil utama</th></tr>
  <tr><td>1</td><td>Master prompt UAS + PRD v2.0: bangun “Marriott International – AI Lost &amp; Found Matching System”; mulai Phase 1 audit tanpa mengubah DB.</td><td>Audit read-only Supabase: 9 tabel ada, RLS on, DB kosong; 3 temuan kritis (eskalasi role, grant DML hilang, policy foto guest salah) → <span class="code" style="padding:.1mm .8mm">docs/PHASE1_AUDIT.md</span> + rencana migrasi.</td></tr>
  <tr><td>2</td><td>“iya lanjut” (persetujuan rencana + arsitektur + seed).</td><td>Migrasi 001–005; backend Flask 40+ endpoint; AI service CLIP + multilingual MiniLM; frontend lengkap; seed 6 properti, 15 akun, 9 barang temuan, 10 laporan, 90 kandidat, klaim &amp; pengembalian nyata.</td></tr>
  <tr><td>3</td><td>“kalo udah lesepreview di lokal”</td><td>Preview lokal dijalankan; Playwright E2E 20 skenario lulus; evaluasi AI P@5 0,16 · Recall@5 1,00 · Top-1 1,00 · FMR@high 0%.</td></tr>
  <tr><td>4</td><td>“elevate desainnya… tambahkan foto Marriott… perbaiki user flow”</td><td>Aset foto hotel/kota (dioptimasi), landing + auth berfoto, hero banner tiap role, wizard lapor 3 langkah, quick demo login, perbaikan race login.</td></tr>
  <tr><td>5</td><td>“buat websitenya lebih ringan… fokus ke MVP… jangan isikan dashboard di user”</td><td>Hapus 6 halaman dashboard/analytics/Recharts; route langsung ke tugas; bundle 1.016 kB → ±586 kB; gambar 4,9 MB → 1,4 MB; skeleton loading.</td></tr>
  <tr><td>6</td><td>“alurnya jangan terlalu rumit… futuristic elegant dan luxury… icon bergerak”</td><td>Klaim langsung pada kandidat belum ditolak; tahap <i>Preparing</i> opsional; <i>Returned to Guest</i> otomatis <i>closed</i>; HUD grid, aurora, orbit ring, partikel, marquee, ikon beranimasi.</td></tr>
  <tr><td>7</td><td>“pas ngetik ga bisa langsung 1 kalimat… cek agar semua sistem berjalan lancar”</td><td>Diagnosis effect <span class="code" style="padding:.1mm .8mm">Modal</span> memanggil <span class="code" style="padding:.1mm .8mm">focus()</span> tiap render → perbaikan <span class="code" style="padding:.1mm .8mm">onCloseRef</span> + regression test; audit log backend menemukan koneksi pooler basi → pool <span class="code" style="padding:.1mm .8mm">max_idle/lifetime</span> + retry.</td></tr>
  <tr><td>8</td><td>“maksimalkan fiturnya, persingkat semua tahapan, elevate desain…”</td><td>Fitur <b>Cari Barang Temuan</b> (katalog + prefill wizard), approve klaim satu langkah dengan status pengembalian, quick-fill catatan, partikel/marquee/ikon bergerak.</td></tr>
  <tr><td>9</td><td>“isikan logo marriott bonvoy”</td><td>Wordmark Marriott vektor (3 warna) + lockup BONVOY di landing, auth, sidebar, loader, cover guidebook.</td></tr>
  <tr><td>10</td><td>“guide booknya jadiin pdf” + “sesuaikan dengan soal UAS”</td><td>Guidebook MD/HTML/PDF 10 halaman; laporan UAS 15 halaman + cover + lampiran; slide presentasi; screenshot aplikasi.</td></tr>
</table>
<div class="callout"><b>Peran manusia (mahasiswa):</b> menetapkan masalah bisnis &amp; memilih Opsi A, memberikan PRD, kredensial Supabase, menyetujui migrasi, mengevaluasi hasil desain/keamanan, melaporkan bug (input modal), dan mengarahkan penyederhanaan MVP serta gaya visual. Agen mengeksekusi audit, kode, uji, dan dokumentasi berdasarkan arahan tersebut.</div>
""", "Lampiran A-1", "Log Coding Agent")

appA2 = page("""
<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran A — Log Coding Agent (2/2): Kendala &amp; Perbaikan</h2>
<div class="goldline"></div>
<table class="tbl">
  <tr><th style="width:4%">#</th><th style="width:26%">Kendala</th><th>Akar masalah</th><th style="width:28%">Perbaikan &amp; verifikasi</th></tr>
  <tr><td>1</td><td>Koneksi host <span class="code" style="padding:.1mm .8mm">db.&lt;ref&gt;.supabase.co</span> gagal</td><td>Host hanya IPv6, tidak ada rute dari mesin</td><td>Gunakan session pooler <span class="code" style="padding:.1mm .8mm">aws-0-eu-west-1.pooler.supabase.com</span></td></tr>
  <tr><td>2</td><td>Semua rute POST 405</td><td><span class="code" style="padding:.1mm .8mm">register_blueprint(url_prefix="/api")</span> menimpa prefix blueprint</td><td>Gabungkan prefix <span class="code" style="padding:.1mm .8mm">"/api" + bp.url_prefix</span>; diuji ulang</td></tr>
  <tr><td>3</td><td>POST laporan/barang temuan 500</td><td><span class="code" style="padding:.1mm .8mm">require_fields</span> belum diimpor</td><td>Import diperbaiki; pyflakes menunjukkan 0 undefined name</td></tr>
  <tr><td>4</td><td>AI matching 500</td><td>ID kandidat bertipe <span class="code" style="padding:.1mm .8mm">uuid.UUID</span> tidak dapat diserialisasi JSON</td><td><span class="code" style="padding:.1mm .8mm">str(id)</span> saat menyusun payload; seed matching berhasil (9 kandidat)</td></tr>
  <tr><td>5</td><td>Foto found item tidak tampil untuk Guest</td><td>Policy Storage hanya staf/GM</td><td>Migrasi 006 (kandidat match) &amp; 007 (barang tersedia di katalog); security test tetap menolak objek tak terkait</td></tr>
  <tr><td>6</td><td>Login sesekali menggantung 30 dtk</td><td><span class="code" style="padding:.1mm .8mm">getSession()</span> dalam callback auth → deadlock lock</td><td>Token provider membaca <span class="code" style="padding:.1mm .8mm">sessionRef</span>; pemuatan profil ditunda keluar callback</td></tr>
  <tr><td>7</td><td>Terlempar ke dashboard setelah pindah halaman</td><td><span class="code" style="padding:.1mm .8mm">navigate('/')</span> manual berbenturan dengan <span class="code" style="padding:.1mm .8mm">&lt;Navigate&gt;</span></td><td>Redirect sepenuhnya lewat state user</td></tr>
  <tr><td>8</td><td>Mengetik di modal harus klik tiap kata</td><td>Effect <span class="code" style="padding:.1mm .8mm">Modal</span> bergantung pada <span class="code" style="padding:.1mm .8mm">onClose</span> → <span class="code" style="padding:.1mm .8mm">focus()</span> tiap render</td><td><span class="code" style="padding:.1mm .8mm">onCloseRef</span> + dependency <span class="code" style="padding:.1mm .8mm">[open]</span>; regression test <span class="code" style="padding:.1mm .8mm">pressSequentially</span> lulus</td></tr>
  <tr><td>9</td><td>Modal terpotong saat halaman di-scroll</td><td>Wrapper beranimasi menyisakan <span class="code" style="padding:.1mm .8mm">transform</span> → containing block <span class="code" style="padding:.1mm .8mm">position:fixed</span></td><td>Animasi tanpa transform menetap + reset <span class="code" style="padding:.1mm .8mm">overlay.scrollTop</span></td></tr>
  <tr><td>10</td><td><span class="code" style="padding:.1mm .8mm">/api/me</span> sesekali 500</td><td>Pooler menutup koneksi idle pool</td><td><span class="code" style="padding:.1mm .8mm">min_size=0, max_idle=90s, max_lifetime=900s</span>; retry baca sekali</td></tr>
  <tr><td>11</td><td>Registrasi gagal “email rate limit exceeded”</td><td>SMTP bawaan Supabase dibatasi</td><td>Pesan error diperjelas; akun demo dikonfirmasi manual; saran SMTP kustom di guidebook</td></tr>
  <tr><td>12</td><td>Filter cepat menampilkan hasil lama</td><td>Respons lambat datang tidak berurutan</td><td><span class="code" style="padding:.1mm .8mm">requestSeq</span> — hanya respons terbaru diterapkan</td></tr>
  <tr><td>13</td><td>Tombol “Record Found Item” tidak membuka modal saat sudah di /hk/found</td><td>Effect hanya jalan saat mount</td><td>Effect bereaksi terhadap query param <span class="code" style="padding:.1mm .8mm">?new=1</span></td></tr>
  <tr><td>14</td><td>Halaman lambat 5–10 detik</td><td>Round-trip pooler ±0,8 dtk/query</td><td>Batch signed URL, prefetch embedding, batch upsert, skeleton; catat region untuk deploy</td></tr>
</table>
<h3>Verifikasi otomatis terakhir</h3>
<table class="tbl">
  <tr><th>Suite</th><th style="width:22%">Hasil</th><th>Cakupan</th></tr>
  <tr><td><span class="code" style="padding:.1mm .8mm">pytest tests/backend tests/security -q</span></td><td><span class="tag green">32 passed</span></td><td>15 unit scoring engine (cosine, combined, klasifikasi, bobot kustom) + 17 security (RLS per role, anti-eskalasi, isolasi properti, Storage privat, katalog)</td></tr>
  <tr><td><span class="code" style="padding:.1mm .8mm">npx playwright test</span></td><td><span class="tag green">19 passed</span></td><td>Auth &amp; guard (4), guest flow lengkap (4), housekeeping (2), admin (4), global manager (3), responsive mobile/tablet (2) — Chrome nyata, cek console &amp; network error</td></tr>
  <tr><td><span class="code" style="padding:.1mm .8mm">npx tsc --noEmit &amp;&amp; npm run build</span></td><td><span class="tag green">lulus</span></td><td>Bundle JS ±586 kB (gzip ±157 kB), aset gambar ±1,4 MB</td></tr>
  <tr><td><span class="code" style="padding:.1mm .8mm">python ai-service/evaluation/evaluate.py</span></td><td><span class="tag green">selesai</span></td><td>Dataset 90 pasangan; Top-1 1,00; Recall@5 1,00; P@5 0,16; FMR@high 0%; FMR@medium 1,22%</td></tr>
  <tr><td>Health check API</td><td><span class="tag green">ok</span></td><td>backend ok · database true · AI models loaded · frontend 200</td></tr>
</table>
""", "Lampiran A-2", "Log Coding Agent")

# --------------------------------------------------------------------------- APPENDIX B (1 page)
appB = page("""
<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran B — Tabel Pengujian Fungsional (Black-Box) &amp; Evaluasi AI</h2>
<div class="goldline"></div>
<table class="tbl">
  <tr><th style="width:4%">ID</th><th style="width:26%">Skenario / fitur</th><th style="width:22%">Input / langkah</th><th style="width:26%">Hasil yang diharapkan</th><th style="width:8%">Status</th></tr>
  <tr><td>T-01</td><td>Registrasi &amp; login Guest</td><td>Daftar akun baru / login akun demo</td><td>Masuk ke /guest/reports; token tervalidasi; halaman sesuai role</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-02</td><td>Route guard antar role</td><td>Guest membuka /admin, /gm/users</td><td>Dialihkan ke /guest/reports; akses ditolak</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-03</td><td>Lapor barang hilang (wizard + foto)</td><td>3 langkah + unggah JPEG; validasi kosong diuji</td><td>Laporan tersimpan dengan kode <span class="code" style="padding:.1mm .8mm">LST-…</span>; error validasi tampil</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-04</td><td>AI matching otomatis + tampilan kandidat</td><td>Submit laporan baru</td><td>Kandidat muncul dengan skor visual, teks, gabungan &amp; ring skor</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-05</td><td>Katalog barang temuan &amp; prefill</td><td>Buka /guest/search → “Ini barang saya”</td><td>Kartu tampil + wizard terisi otomatis dari barang temuan</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-06</td><td>Cari &amp; filter My Reports</td><td>Kata kunci + filter status</td><td>Data terfilter benar; hanya laporan milik sendiri</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-07</td><td>Ajukan klaim</td><td>Submit claim + bukti identifikasi</td><td>Klaim pending dibuat; diarahkan ke Claims &amp; returns; notifikasi masuk</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-08</td><td>Housekeeping catat + update barang temuan</td><td>Modal Record found item (foto) → Update lokasi</td><td>Kode <span class="code" style="padding:.1mm .8mm">FND-…</span> dibuat; lokasi berubah; status terbatas stored/unclaimed</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-09</td><td>Admin tinjau kandidat</td><td>Filter level; Approve / Reject</td><td>Status review berubah; barang → matched; isolasi properti terjaga</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-10</td><td>Admin verifikasi klaim</td><td>Approve (Ready for Collection) / Reject (alasan)</td><td>Return record dibuat; notifikasi terkirim; penolakan mengembalikan status</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-11</td><td>Pengembalian &amp; pelacakan</td><td>Update status Ready → Returned to Guest</td><td>Timeline tamu diperbarui; kasus otomatis closed; resi wajib saat Shipped</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-12</td><td>Global Manager — properti &amp; pengguna</td><td>Add/Edit/Delete properti; ubah role</td><td>CRUD berhasil; hapus ditolak bila ada relasi; role berubah &amp; tercatat audit</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-13</td><td>RLS &amp; Storage security</td><td>JWT tiap role via REST/Storage API</td><td>Anon ditolak; guest hanya data sendiri; staf per properti; guest tak bisa ubah role; signed URL sesuai policy</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-14</td><td>Responsive mobile/tablet</td><td>390×844 &amp; 820×1180</td><td>Tidak ada overflow horizontal; drawer sidebar berfungsi</td><td><span class="tag green">Lulus</span></td></tr>
  <tr><td>T-15</td><td>Fokus input modal (regresi)</td><td><span class="code" style="padding:.1mm .8mm">pressSequentially</span> satu kalimat penuh</td><td>Seluruh kalimat masuk tanpa kehilangan fokus</td><td><span class="tag green">Lulus</span></td></tr>
</table>
<h3>Evaluasi AI berlabel — detail per metrik</h3>
<div class="two">
  <table class="tbl" style="margin-bottom:0">
    <tr><th>Metrik</th><th style="width:28%">Nilai</th><th>Catatan</th></tr>
    <tr><td>Precision@5</td><td><b>0,16</b></td><td>Maksimum teoretis 0,20 (1 item relevan per query); 8 item relevan masuk 5 teratas</td></tr>
    <tr><td>Recall@5</td><td><b>1,00</b></td><td>Semua item relevan ditemukan di 5 kandidat teratas</td></tr>
    <tr><td>Top-1 Accuracy</td><td><b>1,00</b></td><td>Kandidat peringkat 1 benar untuk 8 laporan ber-ground-truth</td></tr>
    <tr><td>False Match Rate @medium (≥65)</td><td><b>1,22%</b></td><td>1 dari 82 pasangan non-relevan mendapat skor ≥ 65</td></tr>
    <tr><td>False Match Rate @high (≥85)</td><td><b>0,00%</b></td><td>Tidak ada false match pada ambang High</td></tr>
  </table>
  <div class="mini">
    <h4>Metodologi &amp; keterbatasan</h4>
    <ul>
      <li>Dataset: <span class="code" style="padding:.1mm .8mm">ai-service/evaluation/dataset.json</span> — 10 laporan × 9 barang = 90 pasangan; 8 relevan; <i>hard negative</i> dua tas hitam berbeda; deskripsi Indonesia vs Inggris.</li>
      <li>Model <i>zero-shot pretrained</i> (CLIP ViT-B/32 + paraphrase-multilingual-MiniLM-L12-v2), bobot 0,6/0,4, ambang 85/65; tanpa fine-tuning sehingga tidak ada kebocoran data latih.</li>
      <li>Keterbatasan: dataset kecil buatan penyusun; foto demo berasal dari Wikimedia/Unsplash; label relevansi bersifat skenario, bukan penilaian petugas nyata.</li>
      <li>Hasil dapat direproduksi: <span class="code" style="padding:.1mm .8mm">python ai-service/evaluation/evaluate.py</span> (35,6 detik CPU).</li>
    </ul>
  </div>
</div>
""", "Lampiran B", "Pengujian &amp; Evaluasi AI")

# --------------------------------------------------------------------------- APPENDIX C
appC = page("""
<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran C — Daftar Pustaka</h2>
<div class="goldline"></div>
<ol style="font-size:8.8pt;line-height:1.55;padding-left:5mm">
  <li>Marriott International, Inc. (2026). <i>Marriott International Reports Fourth Quarter and Full Year 2025 Results</i>. [Online]. Tersedia: https://marriott.gcs-web.com/news-releases/news-release-details/marriott-international-reports-fourth-quarter-and-full-year-2025 (diakses 22 Desember 2026).</li>
  <li>Marriott International, Inc. (2026). <i>2025 Annual Report</i>. U.S. Securities and Exchange Commission (Form 10-K/ARS). [Online]. Tersedia: https://sec.gov/Archives/edgar/data/1048286/000114036126011592/ny20062722x773_ars.pdf (diakses 22 Desember 2026).</li>
  <li>Dokumen internal proyek: <i>Product Requirements Document (PRD) — Marriott International AI Lost &amp; Found Matching System, Version 2.0 Final</i>, 22 Desember 2026 (14 halaman).</li>
  <li>Dokumen internal proyek: <i>Soal UAS AI dalam Bisnis — UAS Proyek Individu, Opsi A/B</i>, 2026.</li>
  <li>Radford, A., et al. (2021). <i>Learning Transferable Visual Models From Natural Language Supervision</i> (CLIP). ICML. Hugging Face model card: https://huggingface.co/openai/clip-vit-base-patch32.</li>
  <li>Reimers, N., &amp; Gurevych, I. (2020). <i>Making Monolingual Sentence Embeddings Multilingual using Knowledge Distillation</i>. EMNLP. Model: https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2.</li>
  <li>Supabase Documentation — Database, Row Level Security, Auth, Storage. https://supabase.com/docs (diakses 22 Desember 2026).</li>
  <li>PostgreSQL Global Development Group. <i>PostgreSQL 17 Documentation</i>. https://www.postgresql.org/docs/17/ (diakses 22 Desember 2026).</li>
  <li>Pallets Projects. <i>Flask Documentation</i>. https://flask.palletsprojects.com/ (diakses 22 Desember 2026).</li>
  <li>Meta Open Source. <i>React Documentation</i>. https://react.dev/ (diakses 22 Desember 2026).</li>
  <li>Microsoft. <i>Playwright Documentation</i>. https://playwright.dev/docs/intro (diakses 22 Desember 2026).</li>
  <li>Hugging Face. <i>Transformers Documentation</i>. https://huggingface.co/docs/transformers/ (diakses 22 Desember 2026).</li>
  <li>Wikimedia Commons. <i>File:Marriott International.svg</i> (logo wordmark; lisensi merek untuk demonstrasi akademik). https://commons.wikimedia.org/wiki/File:Marriott_International.svg (diakses 22 Desember 2026).</li>
  <li>Unsplash. Foto stok hotel &amp; kota (hero dan kartu properti) untuk keperluan demo akademik. https://unsplash.com/license (diakses 22 Desember 2026).</li>
  <li>Dokumentasi internal proyek: <span class="code" style="padding:.1mm .8mm">README.md</span>, <span class="code" style="padding:.1mm .8mm">docs/PHASE1_AUDIT.md</span>, <span class="code" style="padding:.1mm .8mm">docs/TEST_REPORT.md</span>, <span class="code" style="padding:.1mm .8mm">docs/GUIDEBOOK.pdf</span>, <span class="code" style="padding:.1mm .8mm">docs/AGENT_CODING_LOG.md</span>.</li>
</ol>
<div class="navybox" style="margin-top:4mm">
  <h4>Pernyataan Integritas Akademik</h4>
  <p style="margin-bottom:0">Laporan dan aplikasi ini dikerjakan secara individu. Penggunaan AI coding agent (OpenCode + DeepSeek V4.1 Flash) diwajibkan dalam soal UAS dan didokumentasikan secara jujur pada Lampiran A serta <span class="code" style="padding:.1mm .8mm;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)">docs/AGENT_CODING_LOG.md</span>. Seluruh data yang digunakan adalah data dummy/simulasi; tidak ada data pribadi pelanggan nyata yang disertakan. Kredensial (password database &amp; kunci API) tidak disimpan di repositori publik — hanya di berkas <span class="code" style="padding:.1mm .8mm;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)">.env</span> lokal yang di-.gitignore. Proyek ini bukan sistem resmi Marriott International.</p>
</div>
<div class="end"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System</span><span>Laporan UAS — 15 halaman + lampiran</span></div>
""", "Lampiran C", "Daftar Pustaka")

HTML = f"""<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Laporan Proyek UAS — Marriott Bonvoy AI Lost &amp; Found Matching System</title><style>{CSS}</style></head>
<body>
{cover}
{p1}
{p2}
{p3}
{p4}
{p5}
{p6}
{p7}
{p8}
{p9}
{p10}
{p11}
{p12}
{p13}
{p14}
{p15}
{appA1}
{appA2}
{appB}
{appC}
</body></html>"""

OUT.write_text(HTML, encoding="utf-8")
print("wrote", OUT, len(HTML), "chars")
