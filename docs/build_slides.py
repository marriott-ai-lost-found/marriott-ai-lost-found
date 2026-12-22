"""Generator slide presentasi UAS (16:9) -> docs/SLIDES_PRESENTASI.html.
Jalankan: python docs/build_slides.py  lalu  node docs/build_slides_pdf.mjs
"""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "SLIDES_PRESENTASI.html"

CSS = """
@page{size:1280px 720px;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#0b1526}
body{font-family:'Segoe UI',system-ui,-apple-system,Arial,sans-serif;color:#1F2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{width:1280px;height:720px;position:relative;overflow:hidden;page-break-after:always;padding:52px 60px 58px;background:#F5F7FA}
.slide:last-child{page-break-after:auto}
.slide.dark{background:linear-gradient(135deg,#0C1828 0%,#14263D 55%,#223755 100%);color:#fff}
.slide .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(100,116,139,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(100,116,139,.08) 1px,transparent 1px);background-size:46px 46px;pointer-events:none}
.slide.dark .grid{background-image:linear-gradient(rgba(148,197,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,197,255,.07) 1px,transparent 1px)}
.slide .glow{position:absolute;border-radius:50%;filter:blur(80px);pointer-events:none}
.kick{font-size:12px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#9E7C45;margin:0 0 8px}
.dark .kick{color:#D5BB85}
h1{font-family:Georgia,'Times New Roman',serif;font-size:58px;line-height:1.06;margin:0;font-weight:600}
h2{font-family:Georgia,'Times New Roman',serif;font-size:36px;color:#14263D;margin:0 0 6px;font-weight:600;line-height:1.12}
.dark h2{color:#fff}
.rule{height:3px;width:64px;background:linear-gradient(90deg,#B9975B,#F3D9A4);border-radius:2px;margin:14px 0 24px}
.sub{font-size:17px;color:#64748B;margin:6px 0 0;max-width:980px}
.dark .sub{color:#C8D2E1}
.foot{position:absolute;left:60px;right:60px;bottom:22px;display:flex;justify-content:space-between;font-size:11px;color:#94A3B8;border-top:1px solid rgba(148,163,184,.3);padding-top:10px;letter-spacing:.04em}
.dark .foot{color:#7C93B0;border-color:rgba(255,255,255,.12)}
.cols{display:grid;gap:22px}
.c2{grid-template-columns:1fr 1fr}.c3{grid-template-columns:repeat(3,1fr)}.c4{grid-template-columns:repeat(4,1fr)}
.card{background:#fff;border:1px solid #E2E8F0;border-radius:18px;padding:22px 24px;box-shadow:0 10px 30px -18px rgba(20,38,61,.25)}
.dark .card{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.14);box-shadow:none;backdrop-filter:blur(6px)}
.card h3{margin:0 0 8px;font-size:19px;color:#14263D;display:flex;align-items:center;gap:10px}
.dark .card h3{color:#F3D9A4}
.card p,.card li{font-size:14.5px;line-height:1.55;color:#334155;margin:0 0 6px}
.dark .card p,.dark .card li{color:#DCE5F0}
.card ul{margin:0;padding-left:18px}
.ico{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#D5BB85,#9E7C45);color:#0C1828;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;flex:none}
.badge{display:inline-block;padding:5px 12px;border-radius:99px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#F3ECDC;color:#7E6136;margin:0 6px 6px 0}
.badge.c{background:#CFFAFE;color:#155E75}.badge.g{background:#DCFCE7;color:#166534}.badge.n{background:#E0E7FF;color:#3730A3}
.big{font-family:Georgia,serif;font-size:44px;font-weight:700;color:#14263D;line-height:1}
.dark .big{color:#F3D9A4}
.num{font-family:Georgia,serif;font-size:22px;color:#B9975B;font-weight:700;margin-right:6px}
.flow{display:flex;align-items:center;gap:10px;margin-top:8px}
.flow .step{flex:1;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:16px 14px;text-align:center;font-size:13.5px;line-height:1.4;color:#334155}
.flow .step b{display:block;color:#14263D;font-size:15px;margin-bottom:4px}
.flow .step.hot{border-color:#B9975B;background:#FBF7EE}
.flow .ar{color:#B9975B;font-weight:800;font-size:20px}
.dark .flow .step{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.14);color:#DCE5F0}
.dark .flow .step b{color:#F3D9A4}
.shotrow{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:6px}
.shotrow.one{grid-template-columns:1fr}
.shot{width:100%;border-radius:14px;border:1px solid rgba(255,255,255,.18);box-shadow:0 20px 44px -20px rgba(0,0,0,.6);display:block}
.cap{font-size:12.5px;color:#9FB3CC;margin-top:8px}
table.s{width:100%;border-collapse:collapse;font-size:14px}
table.s th{background:#14263D;color:#fff;text-align:left;padding:10px 12px;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em}
table.s td{padding:10px 12px;border-bottom:1px solid #E2E8F0;color:#334155;vertical-align:top}
table.s tr:nth-child(even) td{background:#fff}
.cover-logo{height:44px;width:auto}
.formula{font-family:Consolas,'Courier New',monospace;font-size:20px;background:#0C1828;color:#F3D9A4;border-radius:14px;padding:16px 20px;line-height:1.5}
.note{font-size:12.5px;color:#64748B;margin-top:10px}
.dark .note{color:#9FB3CC}
"""

def slide(inner: str, foot: str, cls: str = "") -> str:
    return f'<section class="slide {cls}"><div class="grid"></div>{inner}<div class="foot"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System — UAS AI dalam Bisnis</span><span>{foot}</span></div></section>'


def header(kick: str, title: str, sub: str = "") -> str:
    return f'<p class="kick">{kick}</p><h2>{title}</h2><div class="rule"></div>' + (f'<p class="sub" style="margin-bottom:20px">{sub}</p>' if sub else "")


slides = []

# 1 COVER
slides.append(f"""
<section class="slide dark" style="padding:0">
  <div class="grid"></div>
  <div class="glow" style="width:520px;height:520px;right:-140px;top:-160px;background:radial-gradient(circle,rgba(213,187,133,.45),transparent 65%)"></div>
  <div class="glow" style="width:460px;height:460px;left:-160px;bottom:-180px;background:radial-gradient(circle,rgba(56,189,248,.35),transparent 65%)"></div>
  <div style="position:relative;height:100%;padding:58px 68px;display:flex;flex-direction:column">
    <img class="cover-logo" src="../frontend/public/images/marriott-wordmark-gold.svg" alt="Marriott Bonvoy">
    <div style="font-size:11px;font-weight:700;letter-spacing:.42em;text-transform:uppercase;color:#D5BB85;margin-top:10px">Bonvoy · Lost &amp; Found AI Matching</div>
    <div style="margin-top:auto">
      <p class="kick" style="margin-bottom:14px">UAS AI dalam Bisnis · Proyek Individu · Opsi A</p>
      <h1 style="font-size:62px;max-width:1050px">Setiap barang hilang punya <span style="background:linear-gradient(90deg,#D5BB85,#FDE9C8,#7DD3FC,#D5BB85);-webkit-background-clip:text;background-clip:text;color:transparent;font-style:italic">jalan pulang.</span></h1>
      <p class="sub" style="font-size:19px;margin-top:20px;max-width:900px">Marriott Bonvoy AI Lost &amp; Found Matching System — sistem informasi lintas properti dengan Computer Vision (CLIP) dan NLP multibahasa, dibangun bersama AI coding agent.</p>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid rgba(255,255,255,.16);padding-top:18px;margin-top:26px;font-size:14px;color:#C8D2E1">
      <div><b style="color:#fff">Ni Putu Kristina</b><br>NIM 246120940046 · AI dalam Bisnis</div>
      <div style="text-align:center">React · TypeScript · Flask · Supabase · CLIP · Sentence Transformers</div>
      <div style="text-align:right">22 Desember 2026<br><span style="color:#7C93B0;font-size:12px">Academic prototype — bukan sistem resmi Marriott</span></div>
    </div>
  </div>
</section>""")

# 2 PROBLEM
slides.append(slide(header("01 · Masalah Bisnis", "Marriott: 9.800+ properti, satu standar layanan tamu", "Barang tertinggal &amp; temuan ditangani manual, terpisah per properti, dan tidak transparan.") + """
<div class="cols c4" style="margin-bottom:20px">
  <div class="card"><div class="big">9.805</div><p style="margin-top:6px"><b>properti</b> di 145 negara &amp; teritori (FY2025)</p></div>
  <div class="card"><div class="big">271 jt</div><p style="margin-top:6px">anggota <b>Marriott Bonvoy</b> — pengalaman tamu jadi keunggulan</p></div>
  <div class="card"><div class="big">$26,2 M</div><p style="margin-top:6px">pendapatan FY2025 · laba bersih $2,6 M</p></div>
  <div class="card"><div class="big">30 mnt</div><p style="margin-top:6px">estimasi waktu pencarian manual per kasus (PRD)</p></div>
</div>
<div class="cols c2">
  <div class="card"><h3><span class="ico">!</span>Masalah proses Lost &amp; Found</h3><ul>
    <li><b>Pencocokan manual</b> foto &amp; catatan per properti — lambat (20 mnt) &amp; tidak konsisten.</li>
    <li><b>Hambatan bahasa:</b> tamu menulis Indonesia, petugas Inggris (“jam tangan” vs “wristwatch”).</li>
    <li><b>Barang mirip</b> (dua tas hitam) mudah tertukar.</li>
    <li><b>Lintas properti</b> (hilang di Bali, ditemukan di Jakarta) tanpa pencarian terpusat.</li>
    <li><b>Klaim tanpa bukti baku</b>, tanpa tracking &amp; notifikasi; respons awal ±60 menit.</li></ul></div>
  <div class="card" style="border-color:#B9975B;background:#FBF7EE"><h3><span class="ico">★</span>Peluang AI (Opsi A)</h3>
    <p><b>Computer Vision (CLIP)</b> membandingkan foto barang lintas properti dalam hitungan detik, dan <b>multilingual Sentence Transformers</b> memahami deskripsi lintas bahasa secara semantik.</p>
    <p>AI hanya memberi <b>rekomendasi kandidat + skor</b>; <b>verifikasi manusia</b> (petugas hotel) tetap menjadi keputusan akhir kepemilikan barang.</p>
    <div><span class="badge">Visual similarity</span><span class="badge c">Semantic text</span><span class="badge g">Human-in-the-loop</span></div></div>
</div>""", "Slide 2"))

# 3 AS-IS vs TO-BE
slides.append(slide(header("02 · Analisis Proses", "As-is → To-be: Lapor – Dicocokkan AI – Diambil kembali") + """
<p class="kick" style="margin-top:4px">As-is (manual)</p>
<div class="flow">
  <div class="step" style="background:#FEF2F2;border-color:#FECACA"><b>1. Tamu lapor</b>telepon/verbal, data tidak lengkap</div><div class="ar">→</div>
  <div class="step" style="background:#FEF2F2;border-color:#FECACA"><b>2. Catatan terpisah</b>buku/spreadsheet per properti</div><div class="ar">→</div>
  <div class="step" style="background:#FEF2F2;border-color:#FECACA"><b>3. Cari manual</b>compare foto satu per satu (20 mnt)</div><div class="ar">→</div>
  <div class="step" style="background:#FEF2F2;border-color:#FECACA"><b>4. Klaim longgar</b>tanpa bukti baku &amp; audit</div><div class="ar">→</div>
  <div class="step" style="background:#FEF2F2;border-color:#FECACA"><b>5. Pengembalian</b>tanpa tracking &amp; notifikasi</div>
</div>
<p class="kick" style="margin-top:22px">To-be (dengan aplikasi)</p>
<div class="flow">
  <div class="step hot"><b>1. Lapor / Cari</b>wizard 3 langkah + foto, atau pilih dari katalog temuan</div><div class="ar">→</div>
  <div class="step hot"><b>2. AI matching</b>CLIP + multilingual ST, skor gabungan, top-6 kandidat lintas properti</div><div class="ar">→</div>
  <div class="step hot"><b>3. Guest klaim</b>langsung pada kandidat + bukti identifikasi</div><div class="ar">→</div>
  <div class="step hot"><b>4. Admin verifikasi</b>approve (langsung Ready/Shipped) atau reject + alasan</div><div class="ar">→</div>
  <div class="step hot"><b>5. Selesai</b>Returned to Guest → otomatis Closed, tamu dapat notifikasi tiap tahap</div>
</div>
<div class="cols c3" style="margin-top:22px">
  <div class="card"><h3><span class="ico">1</span>Role &amp; hak akses</h3><p>Guest · Housekeeping · Admin · Global Manager — RLS &amp; otorisasi server-side per role dan properti.</p></div>
  <div class="card"><h3><span class="ico">2</span>Fitur kunci</h3><p>Wizard lapor, katalog barang temuan + prefill, AI matching, klaim, verifikasi satu langkah, return tracking, notifikasi, audit log.</p></div>
  <div class="card"><h3><span class="ico">3</span>Prinsip desain</h3><p>MVP ringan tanpa dashboard berlebih; alur dipangkas; AI explainable (visual/teks/gabungan) dan human-in-the-loop.</p></div>
</div>""", "Slide 3"))

# 4 ROLES & FLOW SCREENSHOT
slides.append(slide(header("03 · Alur Pengguna", "Empat role, satu alur yang tuntas", "Setiap role langsung masuk ke halaman tugasnya — tanpa dashboard yang memperlambat.") + """
<div class="cols c4">
  <div class="card"><h3><span class="ico">G</span>Guest</h3><p><b>/guest/reports</b></p><ul><li>Lapor barang hilang (wizard)</li><li>Cari barang temuan (katalog)</li><li>Lihat kandidat AI &amp; skor</li><li>Klaim &amp; lacak pengembalian</li></ul></div>
  <div class="card"><h3><span class="ico">H</span>Housekeeping</h3><p><b>/hk/found</b></p><ul><li>Catat barang temuan + foto wajib</li><li>Lokasi penyimpanan</li><li>Update lokasi &amp; status stored/unclaimed</li><li>Embedding AI dihitung saat unggah</li></ul></div>
  <div class="card"><h3><span class="ico">A</span>Admin</h3><p><b>/admin/matches</b></p><ul><li>Tinjau kandidat AI (approve/reject)</li><li>Verifikasi klaim + bukti</li><li>Approve langsung Ready for Collection / Shipped</li><li>Returns &amp; found items properti</li></ul></div>
  <div class="card"><h3><span class="ico">M</span>Global Manager</h3><p><b>/gm/properties</b></p><ul><li>Kelola properti (CRUD)</li><li>Tetapkan role &amp; properti staf</li><li>Least privilege lintas properti</li><li>Perubahan tercatat audit log</li></ul></div>
</div>
<div class="cols c2" style="margin-top:20px">
  <div class="card" style="border-color:#D5BB85"><h3><span class="ico">→</span>Alur end-to-end (ringkas)</h3>
    <p><b>Housekeeping</b> catat temuan (foto + lokasi) → <b>Guest</b> lapor / pilih dari katalog → <b>AI matching otomatis</b> (CLIP 0,6 + teks 0,4) → <b>Guest</b> Submit claim + bukti → <b>Admin</b> Approve (langsung Ready for Collection / Shipped) atau Reject → <b>Returned to Guest</b> → otomatis <b>Closed</b>.</p></div>
  <div class="card"><h3><span class="ico">✓</span>Prinsip keamanan</h3><p>Guest hanya melihat data sendiri (RLS), staf dibatasi properti, trigger database menolak perubahan <i>role/property_id/email</i> oleh pemilik akun, bucket foto privat + signed URL 10 menit, validasi MIME/ukuran/isi gambar, audit log setiap aksi penting.</p></div>
</div>""", "Slide 4"))

# 5 AI DESIGN
slides.append(slide(header("04 · Desain Fitur AI (Opsi A)", "CLIP + Multilingual Sentence Transformers + Cosine Similarity") + """
<div class="cols c2">
  <div>
    <div class="card" style="margin-bottom:16px"><h3><span class="ico">V</span>Visual — CLIP ViT-B/32</h3><p>Foto laporan &amp; foto barang temuan → <i>image embedding</i> 512-d ternormalisasi L2 → cosine similarity → skor 0–100. <b>openai/clip-vit-base-patch32</b>.</p></div>
    <div class="card" style="margin-bottom:16px"><h3><span class="ico">T</span>Text — Multilingual MiniLM</h3><p>Nama + kategori + warna + merek + deskripsi (Indonesia/Inggris) → embedding 384-d → cosine similarity → skor 0–100. <b>paraphrase-multilingual-MiniLM-L12-v2</b>.</p></div>
    <div class="card"><h3><span class="ico">C</span>Cache &amp; kandidat</h3><p>Embedding di-cache di tabel <b>item_embeddings</b> saat upload → matching cepat. Kandidat: semua found item <i>stored/matched/claim_pending</i> lintas properti; <b>top-6</b> disimpan ke <b>match_results</b>.</p></div>
  </div>
  <div>
    <div class="formula">Combined = 0,6 × visual + 0,4 × teks<br><span style="color:#8FA8C4">High ≥ 85 · Medium 65–84,99 · Low &lt; 65</span></div>
    <div class="card" style="margin-top:16px"><h3><span class="ico">★</span>Contoh nyata (laporan “Jam tangan silver”)</h3>
      <p><b>Input:</b> “Jam tangan analog silver dengan tali kulit coklat, ada goresan halus di kaca.” + foto.</p>
      <p><b>Output top-1: Silver wristwatch (FND-2026-0016)</b> — Visual <b>73,4%</b> · Teks <b>89,4%</b> · Combined <b>79,8% (Medium Match)</b>. Kandidat lain: sunglasses 57,0% (Low) → ditolak petugas.</p>
      <p class="note">AI hanya merekomendasikan; klaim diverifikasi Admin (human-in-the-loop).</p></div>
    <div class="card" style="margin-top:12px;padding:16px 22px"><h3 style="margin-bottom:5px"><span class="ico">E</span>Evaluasi berlabel</h3><p style="margin-bottom:0">90 pasangan (10 laporan × 9 barang, 8 relevan, 82 non-relevan termasuk <i>hard negative</i>): <b>Top-1 1,00 · Recall@5 1,00 · P@5 0,16 · FMR@high 0% · FMR@medium 1,22%</b>.</p></div>
  </div>
</div>""", "Slide 5"))

# 6 ARCHITECTURE & SECURITY
slides.append(slide(header("05 · Arsitektur & Keamanan", "Tiga lapisan: React SPA → Flask REST API → Supabase + AI Service", "") + """
<div class="flow" style="margin-bottom:20px">
  <div class="step" style="background:#14263D;color:#DCE5F0;border-color:#14263D"><b style="color:#F3D9A4">React SPA</b>Vite · TypeScript · Tailwind · Lucide · supabase-js</div><div class="ar">⇄</div>
  <div class="step hot"><b>Flask REST API</b>40+ endpoint · verifikasi JWT · otorisasi role+properti · validasi · audit</div><div class="ar">⇄</div>
  <div class="step"><b>Supabase PostgreSQL</b>9 tabel + cache embedding · RLS · trigger · pooler IPv4</div>
</div>
<div class="flow" style="margin-bottom:22px">
  <div class="step"><b>Supabase Auth</b>Email/password · JWT access token · sesi aman</div><div class="ar">⇄</div>
  <div class="step"><b>Supabase Storage</b>Private bucket lost/found images · signed URL 10 menit</div><div class="ar">⇄</div>
  <div class="step"><b>AI Matching Service</b>Python Flask :8001 · CLIP + MiniLM · PyTorch CPU</div>
</div>
<div class="cols c3">
  <div class="card"><h3><span class="ico">R</span>Row Level Security</h3><p>RLS aktif di semua tabel. Guest = data sendiri; Housekeeping/Admin = properti sendiri; GM = lintas properti (least privilege). Diuji 17 security test dengan JWT tiap role.</p></div>
  <div class="card"><h3><span class="ico">L</span>Anti-eskalasi &amp; privasi</h3><p>Trigger <i>guard_profile_privileges</i> menolak ubah <i>role/property_id/email</i>; registrasi publik selalu Guest; data dummy; service key hanya di backend.</p></div>
  <div class="card"><h3><span class="ico">S</span>Storage &amp; file</h3><p>Bucket privat; policy folder user/properti; guest hanya melihat foto kandidat match &amp; barang tersedia; validasi MIME, ukuran ≤ 5 MB, isi gambar (Pillow).</p></div>
</div>
<p class="note" style="margin-top:16px">Stack: Python 3.12 · Flask 3 · psycopg 3 pool · PostgreSQL 17 (Supabase) · PyTorch 2.16 CPU · Transformers 5.27 · Sentence-Transformers 6.3 · React 18 · Vite 5 · Tailwind 3 · Playwright. ERD: properties 1—N profiles/lost_reports/found_items; lost_reports &amp; found_items 1—N match_results; claims 1—N return_records; notifications &amp; audit_logs terhubung profiles.</p>""", "Slide 6"))

# 7 CODING AGENT
slides.append(slide(header("06 · Implementasi dengan AI Coding Agent", "OpenCode + DeepSeek V4.1 Flash — prompt terstruktur, iterasi terdokumentasi, kode dipahami", "") + """
<div class="cols c2">
  <div class="card"><h3><span class="ico">⚙</span>Alur kerja 6 fase</h3>
    <ol style="padding-left:18px;margin:0"><li><b>Audit read-only</b> PRD + Supabase → 3 temuan kritis (eskalasi role, grant DML, policy foto).</li><li><b>7 migrasi aditif</b> keamanan &amp; fitur (001–007).</li><li><b>Backend + AI service</b> + seed data end-to-end.</li><li><b>Frontend lengkap → disederhanakan ke MVP</b> (dashboard dihapus, bundle 1.016 → ±586 kB).</li><li><b>Uji &amp; perbaiki</b>: 32 pytest + 19 Playwright + evaluasi AI.</li><li><b>Dokumentasi</b>: README, guidebook PDF, laporan, slide, log agent.</li></ol></div>
  <div class="card"><h3><span class="ico">“</span>Contoh prompt penting</h3>
    <p><i>“Mulai dengan PHASE 1: Audit seluruh project dan database… Jangan langsung melakukan perubahan database sebelum audit selesai.”</i> → agen menahan perubahan &amp; menerbitkan laporan audit.</p>
    <p><i>“buat websitenya lebih ringan… fokus ke mvp nya… jangan isikan dashboard di user”</i> → 6 halaman dashboard/analytics dihapus, route langsung ke tugas.</p>
    <p><i>“pas ngetik ga bisa langsung 1 kalimat…”</i> → diagnosis effect <b>Modal.focus()</b> tiap render → perbaikan <b>onCloseRef</b> + regression test.</p></div>
</div>
<div class="cols c4" style="margin-top:18px">
  <div class="card"><h3><span class="ico">1</span>Kendala</h3><p>Rute POST 405 · UUID JSON 500 · deadlock auth lock · fokus modal · koneksi pooler basi · latensi region · rate limit email.</p></div>
  <div class="card"><h3><span class="ico">2</span>Diagnosis</h3><p>Root-cause dicari dari log, kode, &amp; uji reproduksi — bukan menebak; contoh: <i>navigator.locks</i>, <i>transform</i> vs <i>position:fixed</i>.</p></div>
  <div class="card"><h3><span class="ico">3</span>Perbaikan</h3><p>Migrasi 001–007 · <b>sessionRef</b> · <b>onCloseRef</b> · pool <b>max_idle/lifetime</b> + retry · batch signed URL/embedding.</p></div>
  <div class="card"><h3><span class="ico">4</span>Bukti</h3><p>Setiap perbaikan diverifikasi test nyata (Playwright/Chrome + pytest + evaluasi model), tercatat di <b>docs/AGENT_CODING_LOG.md</b>.</p></div>
</div>""", "Slide 7"))

# 8 DEMO LANDING + AI DETAIL
slides.append(f"""
<section class="slide dark">
  <div class="grid"></div>
  <div class="glow" style="width:420px;height:420px;right:-120px;top:-140px;background:radial-gradient(circle,rgba(213,187,133,.35),transparent 65%)"></div>
  {header("07 · Demo Aplikasi", "Dari landing page hingga kandidat AI yang explainable")}
  <div class="shotrow">
    <div><img class="shot" src="laporan-assets/01-landing.jpg" alt=""><p class="cap">Landing page — hero resort, badge <b style="color:#F3D9A4">AI Matching Engine · Online</b>, ticker kapabilitas, CTA lapor/masuk.</p></div>
    <div><img class="shot" src="laporan-assets/06-guest-ai-detail.jpg" alt=""><p class="cap">Detail laporan “Jam tangan silver” — kandidat <b style="color:#F3D9A4">Silver wristwatch</b>: visual 73,4% · teks 89,4% · combined <b>79,8% Medium</b>.</p></div>
  </div>
</section>""")

slides.append(f"""
<section class="slide dark">
  <div class="grid"></div>
  <div class="glow" style="width:420px;height:420px;left:-120px;bottom:-160px;background:radial-gradient(circle,rgba(56,189,248,.3),transparent 65%)"></div>
  {header("08 · Demo Aplikasi", "Katalog barang temuan, housekeeping, & verifikasi admin")}
  <div class="shotrow" style="grid-template-columns:1fr 1fr 1fr">
    <div><img class="shot" src="laporan-assets/04-guest-catalog.jpg" alt=""><p class="cap">Guest — <b style="color:#F3D9A4">Search Found Items</b>: cari &amp; klaim-lapor sekali klik (prefill wizard).</p></div>
    <div><img class="shot" src="laporan-assets/10-housekeeping-modal.jpg" alt=""><p class="cap">Housekeeping — <b style="color:#F3D9A4">Record a found item</b>: foto wajib, lokasi penyimpanan, embedding AI otomatis.</p></div>
    <div><img class="shot" src="laporan-assets/12-admin-claim-modal.jpg" alt=""><p class="cap">Admin — <b style="color:#F3D9A4">Claim verification</b>: bukti tamu, quick-fill, approve langsung Ready for Collection / Shipped.</p></div>
  </div>
  <p class="cap" style="margin-top:14px">Alur teruji end-to-end di browser nyata: lapor → AI matching → klaim → verifikasi → pengembalian → Closed (19 skenario Playwright, 0 error console/network).</p>
</section>""")

# 10 TESTING & AI EVAL
slides.append(slide(header("09 · Pengujian & Evaluasi", "51 pengujian otomatis lulus + evaluasi model berlabel", "") + """
<div class="cols c4" style="margin-bottom:18px">
  <div class="card" style="text-align:center"><div class="big">32</div><p style="margin-top:6px"><b>pytest passed</b><br>15 unit scoring + 17 security RLS/Storage</p></div>
  <div class="card" style="text-align:center"><div class="big">19</div><p style="margin-top:6px"><b>Playwright passed</b><br>4 role + responsive, Chrome nyata</p></div>
  <div class="card" style="text-align:center"><div class="big">100%</div><p style="margin-top:6px"><b>Top-1 &amp; Recall@5</b><br>8/8 laporan ber-ground-truth</p></div>
  <div class="card" style="text-align:center"><div class="big">0%</div><p style="margin-top:6px"><b>FMR @High</b><br>1,22% @Medium (1/82 pasangan)</p></div>
</div>
<div class="cols c2">
  <table class="s">
    <tr><th>Metrik evaluasi AI</th><th>Nilai</th></tr>
    <tr><td>Precision@5</td><td><b>0,16</b> (maks teoretis 0,20 — 1 relevan/query)</td></tr>
    <tr><td>Recall@5</td><td><b>1,00</b></td></tr>
    <tr><td>Top-1 Accuracy</td><td><b>1,00</b></td></tr>
    <tr><td>False Match Rate @medium (≥65)</td><td><b>1,22%</b> (1 dari 82 non-relevan)</td></tr>
    <tr><td>False Match Rate @high (≥85)</td><td><b>0,00%</b></td></tr>
    <tr><td>Dataset</td><td>10 laporan × 9 barang = 90 pasangan · 8 relevan · <i>hard negative</i></td></tr>
  </table>
  <div>
    <div class="card" style="margin-bottom:14px"><h3><span class="ico">✓</span>Yang diuji Playwright</h3><p>Auth &amp; route guard · guest flow lengkap (wizard, AI, klaim, notifikasi) · housekeeping (found item + update) · admin (review, verifikasi klaim, returns, isolasi properti) · global manager (properties, users) · responsive 390×844 &amp; 820×1180 · regresi fokus input.</p></div>
    <div class="card"><h3><span class="ico">i</span>Keterbatasan</h3><p>Dataset evaluasi kecil &amp; buatan penyusun; foto demo stok; model zero-shot tanpa fine-tuning — perlu validasi petugas nyata sebelum operasional.</p></div>
  </div>
</div>""", "Slide 10"))

# 11 BUSINESS IMPACT
slides.append(slide(header("10 · Dampak Bisnis & KPI", "Sebelum vs sesudah — dengan dasar perhitungan", "") + """
<table class="s" style="margin-bottom:16px">
  <tr><th>KPI</th><th>Sebelum (as-is)</th><th>Sesudah (target/estimasi)</th><th>Dasar perhitungan</th></tr>
  <tr><td>Waktu pencarian item</td><td>30 menit</td><td><b>≤ 10 menit</b></td><td>Top-6 kandidat otomatis + katalog temuan 24/7 (target PRD)</td></tr>
  <tr><td>Waktu pencocokan</td><td>20 menit</td><td><b>≤ 5 menit</b></td><td>AI matching terukur 12–19 detik (CLIP CPU + latensi DB) + verifikasi manusia</td></tr>
  <tr><td>Respons awal ke tamu</td><td>60 menit</td><td><b>≤ 15 menit</b></td><td>Notifikasi in-app otomatis saat lapor, kandidat ditemukan, klaim diproses</td></tr>
  <tr><td>Laporan per hari</td><td>20</td><td><b>30</b></td><td>Input mandiri wizard + prefill katalog mengurangi beban petugas</td></tr>
  <tr><td>Langkah admin per klaim</td><td>verifikasi + 4–5 update</td><td><b>1 keputusan + 1 update</b></td><td>Approve langsung Ready for Collection / Shipped; Returned → auto Closed</td></tr>
  <tr><td>Akurasi rekomendasi AI</td><td>—</td><td><b>Top-1 100% · Recall@5 100%</b></td><td>Evaluasi 90 pasangan berlabel; FMR@high 0%, FMR@medium 1,22%</td></tr>
</table>
<div class="cols c3">
  <div class="card" style="border-color:#B9975B;background:#FBF7EE"><h3><span class="ico">E</span>Efisiensi</h3><p>Pencarian &amp; pencocokan berpindah dari kerja manual berjam-jam menjadi rekomendasi otomatis dalam detik; admin fokus pada keputusan, bukan pencarian data.</p></div>
  <div class="card"><h3><span class="ico">S</span>Kepuasan tamu</h3><p>Transparansi status real-time, notifikasi tiap tahap, katalog mandiri 24/7 — mengurangi telepon berulang &amp; meningkatkan kepercayaan pada merek.</p></div>
  <div class="card"><h3><span class="ico">R</span>Risiko terkendali</h3><p>Human-in-the-loop, bukti klaim terekam, audit log, RLS &amp; storage privat; FMR rendah &amp; ambang High tanpa false match.</p></div>
</div>""", "Slide 11"))

# 12 RISKS & ETHICS
slides.append(slide(header("11 · Risiko, Etika & Privasi", "AI yang bertanggung jawab di layanan tamu", "") + """
<div class="cols c2">
  <div class="card"><h3><span class="ico">P</span>Privasi data</h3><ul>
    <li>Seluruh data transaksi adalah <b>dummy</b>; tidak ada data pribadi pelanggan nyata.</li>
    <li><b>RLS</b>: Guest hanya melihat data sendiri; staf per properti; GM least privilege.</li>
    <li>Foto di <b>bucket privat</b> + signed URL berumur pendek; kontak tamu tidak tampil ke guest lain.</li>
    <li>Kredensial hanya di <span style="font-family:Consolas;font-size:13px">.env</span> (gitignored); frontend hanya publishable key.</li></ul></div>
  <div class="card"><h3><span class="ico">!</span>False match &amp; salah serah</h3><ul>
    <li>AI <b>tidak pernah</b> memindahkan kepemilikan; klaim wajib bukti identifikasi &amp; persetujuan Admin manusia.</li>
    <li>FMR@high <b>0%</b>, FMR@medium <b>1,22%</b>; Admin melihat skor &amp; foto untuk menilai.</li>
    <li>Klaim ditolak → barang kembali tersedia, laporan tetap dapat diklaim pada kandidat lain.</li></ul></div>
  <div class="card"><h3><span class="ico">B</span>Bias &amp; keterbatasan model</h3><ul>
    <li>Dataset evaluasi kecil (90 pasangan) &amp; foto demo stok; model <b>zero-shot</b> dapat keliru pada barang sangat mirip.</li>
    <li>Perlu dataset lebih besar, <i>hard negative</i> tambahan, &amp; validasi petugas nyata sebelum operasional.</li></ul></div>
  <div class="card"><h3><span class="ico">A</span>Akademik, merek &amp; operasional</h3><ul>
    <li>Prototipe akademik independen — <b>bukan sistem resmi Marriott</b>; logo dari Wikimedia Commons untuk demo.</li>
    <li>Latensi pooler region &amp; SMTP bawaan Supabase dicatat sebagai batasan; mitigasi: deploy satu region &amp; SMTP kustom.</li></ul></div>
</div>""", "Slide 12"))

# 13 CONCLUSION
slides.append(f"""
<section class="slide dark">
  <div class="grid"></div>
  <div class="glow" style="width:520px;height:520px;right:-120px;bottom:-200px;background:radial-gradient(circle,rgba(213,187,133,.4),transparent 65%)"></div>
  <div class="glow" style="width:420px;height:420px;left:-140px;top:-160px;background:radial-gradient(circle,rgba(56,189,248,.3),transparent 65%)"></div>
  {header("12 · Kesimpulan & Pengembangan", "MVP ringan yang benar-benar menyelesaikan masalah")}
  <div class="cols c3" style="margin-bottom:18px">
    <div class="card"><h3><span class="ico">✓</span>Kesimpulan</h3><p>Masalah Lost &amp; Found manual lintas properti diselesaikan dengan AI matching foto + teks multibahasa yang nyata (bukan simulasi), terukur (Top-1 100%, FMR@high 0%), dan terlindungi RLS + human-in-the-loop.</p></div>
    <div class="card"><h3><span class="ico">→</span>Saran pengembangan</h3><ul><li>Deploy backend/AI di region database (NFR ≤ 3 dtk).</li><li>SMTP kustom &amp; konfirmasi email.</li><li>OCR nomor seri/nota, kategori otomatis.</li><li>Dataset evaluasi lebih besar; PWA, push/WA, integrasi PMS.</li></ul></div>
    <div class="card"><h3><span class="ico">★</span>Pelajaran coding agent</h3><p>Prompt spesifik + verifikasi nyata (test, log, screenshot) menghasilkan perbaikan berkualitas: bug fokus modal, deadlock auth, dan koneksi pooler ditemukan &amp; diuji ulang, bukan diasumsikan.</p></div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:20px 26px">
    <div><div style="font-family:Georgia,serif;font-size:26px;color:#F3D9A4;font-weight:600">Terima kasih</div><div style="font-size:13px;color:#C8D2E1;margin-top:4px">Demo lokal: <b style="color:#fff">http://127.0.0.1:5173</b> · Guidebook: docs/GUIDEBOOK.pdf · Laporan: docs/LAPORAN_UAS.pdf</div></div>
    <div style="text-align:right;font-size:12px;color:#9FB3CC">Ni Putu Kristina · NIM 246120940046<br>UAS AI dalam Bisnis · 22 Desember 2026<br><span style="color:#7C93B0">Academic prototype — bukan sistem resmi Marriott International</span></div>
  </div>
</section>""")

HTML = f"""<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Slide Presentasi UAS — Marriott Bonvoy AI Lost &amp; Found Matching System</title><style>{CSS}</style></head><body>{''.join(slides)}</body></html>"""
OUT.write_text(HTML, encoding="utf-8")
print("wrote", OUT, len(HTML), "chars", len(slides), "slides")
