"""Patch gaya & perbaikan detail pada generator laporan UAS (dijalankan sekali)."""
from pathlib import Path

p = Path(__file__).resolve().parent / "build_laporan.py"
s = p.read_text(encoding="utf-8")
n_ok = 0
n_miss = 0

def rep(old: str, new: str, count: int = 1) -> None:
    global s, n_ok, n_miss
    c = s.count(old)
    if c < count or c == 0:
        print("MISS:", old[:80].replace("\n", " "))
        n_miss += 1
        return
    s = s.replace(old, new)
    n_ok += 1

# ---------- CSS: pita warna bab + footer baru
rep(""".page.dense{font-size:8.25pt;line-height:1.4;padding:10.5mm 13mm 12mm}""",
    """.page.dense{font-size:8.25pt;line-height:1.4;padding:12mm 13mm 12mm}
.page.dense::after{content:"";position:absolute;left:0;top:0;height:2.6mm;width:100%;background:linear-gradient(90deg,#14263D 0 56%,#9E7C45 56% 70%,#E7CFA0 70% 100%)}
.tourhead{display:flex;align-items:center;gap:2.4mm;margin-bottom:1.2mm}
.tourno{font-family:Georgia,serif;font-size:20pt;font-weight:700;color:#E7CFA0;line-height:1;text-shadow:0 1px 0 rgba(20,38,61,.25)}""")

# ---------- Footer: label lebih ringkas & profesional
rep("""  <div class="pfoot"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System — Laporan Proyek UAS AI dalam Bisnis</span><b>{foot} · {label}</b></div>""",
    """  <div class="pfoot"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System — Laporan Proyek · AI dalam Bisnis · 2026</span><b>{(foot.replace('Halaman', 'Hal.') + ' / 15') if foot.startswith('Halaman') else (foot + ' · ' + label)}</b></div>""")

# ---------- Kicker fungsi tur aplikasi
rep("""    return f'<p class="kicker">Bagian 2 · Aplikasi — Screenshot &amp; Penjelasan</p><h2 class="sec">{title}</h2>""",
    """    return f'<p class="kicker">Tur Aplikasi — Tampilan Nyata &amp; Penjelasannya</p><h2 class="sec">{title}</h2>""")

# ---------- COVER
rep("""    <h1>Laporan Proyek UAS<br><em>AI Lost &amp; Found Matching System</em></h1>""",
    """    <h1>Menemukan Kembali<br><em>yang Hilang</em></h1>""")
rep("""    <p class="sub">Membangun sistem informasi Lost &amp; Found lintas properti berbasis Computer Vision (CLIP) dan Natural Language Processing multibahasa untuk Marriott International bersama AI coding agent.</p>""",
    """    <p class="sub">Laporan proyek <b>Marriott Bonvoy AI Lost &amp; Found Matching System</b> — merancang mesin pencari barang hilang lintas properti dengan Computer Vision dan NLP multibahasa, dikembangkan bersama AI coding agent.</p>""")
rep("""      <div><span>Mata Kuliah</span>AI dalam Bisnis — Ujian Akhir Semester (Proyek Individu)</div>
      <div><span>Jenis Sistem</span>Opsi A — Sistem Informasi dengan Fitur AI</div>""",
    """      <div><span>Mata Kuliah</span>AI dalam Bisnis · Proyek Individu · 2026</div>
      <div><span>Pendekatan</span>Sistem informasi dengan fitur AI: Computer Vision + NLP</div>""")

# ---------- BAB 1
rep("""<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">1. Pendahuluan: Profil Perusahaan, Masalah Bisnis, dan Tujuan</h2>""",
    """<p class="kicker">Bab 1 · Konteks Bisnis</p>
<h2 class="sec">Skala Global, Masalah Lokal: Lost &amp; Found di Jaringan Marriott Bonvoy</h2>""")
rep("""<h3>Profil singkat Marriott International</h3>""", """<h3>Tentang Marriott International</h3>""")
rep("""<h3>Proses bisnis yang dipilih: penanganan barang hilang &amp; temuan (Lost &amp; Found)</h3>""",
    """<h3>Fokus masalah: barang tertinggal dan barang temuan</h3>""")
rep("""<h3>Masalah bisnis</h3>""", """<h3>Enam titik gesekan di lapangan</h3>""")
rep("""<h3>Dampak masalah terhadap bisnis</h3>""", """<h3>Konsekuensi bila dibiarkan</h3>""")
rep("""<td>Kepuasan &amp; biaya</td><td>Komplain berulang, telepon ke CS, serta biaya penyimpanan barang tak terklaim meningkat seiring volume laporan (±20 laporan/hari).</td><td>Asumsi simulasi UAS</td></tr>""",
    """<td>Kepuasan &amp; biaya</td><td>Keluhan berulang dan telepon ke layanan tamu meningkat; ruang penyimpanan barang tak terklaim terus menumpuk seiring volume laporan (±20 laporan/hari).</td><td>Asumsi perencanaan simulasi</td></tr>""")
rep("""<div class="callout"><b>Inti masalah:</b> proses Lost &amp; Found saat ini <b>manual, terpisah per properti, dan tidak transparan</b> — padahal barang temuan dan laporan tamu dapat berada di lokasi, bahasa, bahkan negara yang berbeda. Diperlukan sistem terpusat yang mencocokkan foto dan deskripsi secara cerdas namun tetap menempatkan verifikasi manusia sebagai pengambil keputusan.</div>""",
    """<div class="callout"><b>Rumusan masalah:</b> proses Lost &amp; Found hari ini <b>manual, terkotak per properti, dan minim transparansi</b> — sementara barang temuan dan laporan tamu bisa berada di lokasi, bahasa, bahkan negara berbeda. Dibutuhkan satu sistem terpusat yang mencocokkan foto dan deskripsi secara cerdas, tanpa mencabut peran manusia sebagai pengambil keputusan akhir.</div>""")
rep("""<h3>Tujuan aplikasi</h3>""", """<h3>Apa yang ingin dicapai</h3>""")
rep("""<p style="font-size:7.6pt;color:#64748B;margin-top:1mm"><b>Ruang lingkup:</b> prototipe akademik dengan 6 properti simulasi di 4 negara (Bali, Jakarta, Singapore, Tokyo, Sydney, London), 10 laporan kehilangan &amp; 9 barang temuan awal, 4 role pengguna, serta integrasi nyata Supabase Auth, PostgreSQL, dan Storage privat. Di luar lingkup: integrasi PMS Marriott, data tamu nyata, dan pembayaran/pengiriman lintas negara otomatis.</p>""",
    """<p style="font-size:7.6pt;color:#64748B;margin-top:1mm"><b>Batas lingkup:</b> prototipe akademik dengan enam properti simulasi (Bali, Jakarta, Singapore, Tokyo, Sydney, London), 10 laporan hilang dan 9 barang temuan awal, empat peran pengguna, serta integrasi nyata Supabase Auth, PostgreSQL, dan Storage privat. Tidak mencakup integrasi PMS Marriott, data tamu nyata, maupun pembayaran dan pengiriman lintas negara otomatis.</p>""")

# ---------- BAB 2
rep("""<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">2. Analisis Proses Bisnis dan Kebutuhan Sistem</h2>""",
    """<p class="kicker">Bab 2 · Proses &amp; Kebutuhan</p>
<h2 class="sec">Membaca Ulang Alur Kerja: Dari Catatan Manual ke Pencocokan Cerdas</h2>""")
rep("""<h3>Proses as-is (sebelum aplikasi)</h3>""", """<h3>Alur lama yang berjalan hari ini</h3>""")
rep("""<h3>Proses to-be (setelah aplikasi)</h3>""", """<h3>Alur baru yang ditawarkan solusi</h3>""")
rep("""<h3>Role pengguna &amp; hak akses</h3>""", """<h3>Siapa melakukan apa</h3>""")
rep("""<h3>Daftar fitur utama</h3>""", """<h3>Kemampuan yang dibangun</h3>""")
rep("""<h3>User story utama</h3>""", """<h3>Kebutuhan dari sisi pengguna</h3>""")

# ---------- BAB 3
rep("""<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">3. Perancangan Sistem dan Desain Fitur AI</h2>""",
    """<p class="kicker">Bab 3 · Rancang Bangun</p>
<h2 class="sec">Arsitektur, Data, dan Mesin Pencocok: Cara Solusi Bekerja</h2>""")
rep("""<h3>Arsitektur aplikasi</h3>""", """<h3>Tiga lapisan utama</h3>""")
rep("""<h3>Desain database (ERD ringkas)</h3>""", """<h3>Struktur data relasional</h3>""")
rep("""<h3>Desain fitur AI (Opsi A) — input, output, model, data</h3>""", """<h3>Bagaimana AI membaca foto dan bahasa</h3>""")

# ---------- BAB 4
rep("""<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">4. Implementasi dengan AI Coding Agent</h2>""",
    """<p class="kicker">Bab 4 · Catatan Pengembangan</p>
<h2 class="sec">Di Balik Layar: Membangun Solusi Bersama AI Coding Agent</h2>""")
rep("""<h3>Tools yang digunakan</h3>""", """<h3>Perangkat yang dipakai</h3>""")
rep("""<h3>Alur kerja pengembangan (bertahap, teruji di tiap fase)</h3>""", """<h3>Enam tahap pengerjaan</h3>""")
rep("""<h3>Contoh prompt penting &amp; hasilnya</h3>""", """<h3>Arahan kunci dan respons agen</h3>""")
rep("""<h3>Kendala nyata dan solusinya</h3>""", """<h3>Masalah yang muncul di jalan</h3>""")
rep("""Riwayat Git berisi 14+ commit bertahap""", """Riwayat Git berisi lebih dari 15 commit bertahap""")
rep("""<tr><td>“buat websitenya lebih ringan… fokus ke mvp nya yaitu sistem mencari barang hilang… jangan isikan dashboard di user”</td><td>Menghapus 6 halaman dashboard/analytics, route langsung ke halaman tugas, bundle 1.016 kB → ±586 kB, gambar 4,9 MB → 1,4 MB, menambah skeleton loading.</td></tr>""",
    """<tr><td>“buat websitenya lebih ringan… fokus ke mvp nya yaitu sistem mencari barang hilang… jangan isikan dashboard di user”</td><td>Menghapus enam halaman dashboard/analitik/audit, route langsung ke halaman tugas, bundle 1.016 kB → ±586 kB, gambar 4,9 MB → 1,4 MB, menambah skeleton loading.</td></tr>""")

# ---------- BAB 5
rep("""<p class="kicker">Bagian 1 · Laporan Proyek — 5 Halaman</p>
<h2 class="sec">5. Dampak Bisnis, Evaluasi, Risiko &amp; Kesimpulan</h2>""",
    """<p class="kicker">Bab 5 · Hasil &amp; Arah Lanjut</p>
<h2 class="sec">Menakar Hasil: Dampak Bisnis, Evaluasi, dan Arah Pengembangan</h2>""")
rep("""<h3>Indikator dampak bisnis (KPI) sebelum vs sesudah</h3>""", """<h3>Perubahan yang dapat diukur</h3>""")
rep("""<h3>Evaluasi fitur AI (dataset berlabel)</h3>""", """<h3>Seberapa baik model bekerja</h3>""")
rep("""<h3>Risiko, etika, dan privasi</h3>""", """<h3>Risiko, etika, dan privasi</h3>""")
rep("""<h3>Kesimpulan &amp; saran pengembangan</h3>""", """<h3>Penutup dan langkah berikutnya</h3>""")

# Ganti tabel "Pemetaan terhadap rubrik penilaian UAS" (meniru lembar soal) dengan sorotan kontribusi orisinal
start = s.find("""<h3>Pemetaan terhadap rubrik penilaian UAS</h3>""")
end = s.find("""\"\"\", "Halaman 5", "dari 15", "dense")""")
if start != -1 and end != -1:
    new_block = """<h3>Sorotan kontribusi</h3>
<div class="two">
  <div>
    <ul>
      <li><b>Masalah nyata, solusi terukur.</b> Menyasar proses Lost &amp; Found yang manual dan terpisah properti, lengkap dengan baseline waktu dan target perbaikan yang dapat diuji.</li>
      <li><b>AI yang benar-benar bekerja.</b> CLIP dan multilingual Sentence Transformers menghasilkan skor visual, teks, dan gabungan yang dapat dijelaskan; kualitasnya diuji pada dataset berlabel dengan metrik retrieval dan false-match.</li>
      <li><b>Alur lebih pendek.</b> Tamu dapat langsung mengklaim kandidat, dan satu keputusan Admin dapat langsung menetapkan barang siap diambil atau dikirim.</li>
    </ul>
  </div>
  <div>
    <ul>
      <li><b>Keamanan berlapis.</b> RLS, trigger anti-eskalasi peran, penyimpanan foto privat dengan signed URL, validasi berkas, dan jejak audit.</li>
      <li><b>Disiplin rekayasa.</b> 32 uji otomatis (unit + keamanan) dan 19 skenario peramban nyata menjaga alur utama tetap berjalan; setiap temuan diperbaiki lalu diuji ulang.</li>
      <li><b>Ringan dan fokus.</b> Tanpa dashboard berlebih; peramban memuat bundle kecil dan antarmuka responsif untuk tamu maupun staf.</li>
    </ul>
  </div>
</div>
"""
    s = s[:start] + new_block + s[end:]
    n_ok += 1
else:
    print("MISS: rubric block")
    n_miss += 1

# ---------- TUR APLIKASI (judul lebih editorial)
tour = [
    ("6. Landing Page &amp; Halaman Login", "Tur Aplikasi 1 · Gerbang Masuk: Landing Page dan Login"),
    ("7. Guest — My Lost Reports", "Tur Aplikasi 2 · Ruang Tamu: Daftar Laporan Hilang"),
    ("8. Guest — Search Found Items (Katalog Barang Temuan)", "Tur Aplikasi 3 · Mencari Sendiri: Katalog Barang Temuan"),
    ("9. Guest — Wizard Lapor Barang Hilang (Terisi Otomatis dari Katalog)", "Tur Aplikasi 4 · Melapor Tiga Langkah, Terisi Otomatis dari Katalog"),
    ("10. Fitur AI — Halaman Kandidat dengan Skor Visual, Teks &amp; Gabungan", "Tur Aplikasi 5 · Di Balik Rekomendasi AI: Kandidat dan Skornya"),
    ("11. Guest — Klaim &amp; Pelacakan Pengembalian", "Tur Aplikasi 6 · Klaim dan Perjalanan Barang Kembali ke Tangan Tamu"),
    ("12. Housekeeping — Mencatat Barang Temuan", "Tur Aplikasi 7 · Lini Depan: Housekeeping Mencatat Barang Temuan"),
    ("13. Admin — Antrean Peninjauan Kandidat AI", "Tur Aplikasi 8 · Meja Penyaringan: Admin Meninjau Kandidat AI"),
    ("14. Admin — Verifikasi Klaim &amp; Pemrosesan Pengembalian", "Tur Aplikasi 9 · Keputusan Manusia: Verifikasi Klaim dan Serah Terima"),
    ("15. Global Manager — Manajemen Properti &amp; Penugasan Role", "Tur Aplikasi 10 · Menjaga Jaringan: Properti dan Akses Staf"),
]
for old, new in tour:
    rep(f'shot_section("{old}"', f'shot_section("{new}"')

# ---------- LAMPIRAN
rep("""<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran A — Log Coding Agent (1/2): Prompt Penting &amp; Hasil</h2>""",
    """<p class="kicker">Lampiran A · Catatan Kolaborasi dengan AI Coding Agent</p>
<h2 class="sec">Lampiran A — Apa yang Diminta, Apa yang Dihasilkan (1/2)</h2>""")
rep("""<p class="lead">Aplikasi dikembangkan bersama <b>OpenCode</b> (agen coding terminal) dengan model <b>DeepSeek V4.1 Flash</b>. Log lengkap tersedia di <span class="code" style="padding:.1mm .8mm">docs/AGENT_CODING_LOG.md</span>; berikut ringkasan bukti proses yang jujur: prompt penting, hasil, dan perbaikan.</p>""",
    """<p class="lead">Pengembangan dilakukan dalam sesi kolaboratif bersama <b>OpenCode</b> (agen coding berbasis terminal) dengan model <b>DeepSeek V4.1 Flash</b>. Catatan lengkap tersedia di <span class="code" style="padding:.1mm .8mm">docs/AGENT_CODING_LOG.md</span>; halaman ini merangkum permintaan-permintaan kunci beserta hasilnya.</p>""")
rep("""Playwright E2E 20 skenario lulus; evaluasi AI P@5 0,16""", """Playwright E2E 19 skenario lulus; evaluasi AI P@5 0,16""")
rep("""<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran A — Log Coding Agent (2/2): Kendala &amp; Perbaikan</h2>""",
    """<p class="kicker">Lampiran A · Catatan Kolaborasi dengan AI Coding Agent</p>
<h2 class="sec">Lampiran A — Kendala yang Ditemui dan Cara Mengatasinya (2/2)</h2>""")
rep("""<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran B — Tabel Pengujian Fungsional (Black-Box) &amp; Evaluasi AI</h2>""",
    """<p class="kicker">Lampiran B · Bukti Uji</p>
<h2 class="sec">Lampiran B — Lembar Uji Fungsional dan Hasil Evaluasi Model</h2>""")
rep("""<p class="kicker">Lampiran · Tidak dihitung dalam 15 halaman</p>
<h2 class="sec">Lampiran C — Daftar Pustaka</h2>""",
    """<p class="kicker">Lampiran C · Rujukan</p>
<h2 class="sec">Lampiran C — Sumber dan Bacaan Pendukung</h2>""")
rep("""  <li>Dokumen internal proyek: <i>Soal UAS AI dalam Bisnis — UAS Proyek Individu, Opsi A/B</i>, 2026.</li>""",
    """  <li>Ketentuan tugas mata kuliah <i>AI dalam Bisnis</i> — Proyek Individu, 2026 (dokumen internal kampus).</li>""")
rep("""<div class="end"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System</span><span>Laporan UAS — 15 halaman + lampiran</span></div>""",
    """<div class="end"><span>Marriott Bonvoy · AI Lost &amp; Found Matching System</span><span>Laporan Proyek · 2026</span></div>""")
rep("""<div class="navybox" style="margin-top:4mm">
  <h4>Pernyataan Integritas Akademik</h4>""",
    """<div class="navybox" style="margin-top:4mm">
  <h4>Catatan Kejujuran Akademik</h4>""")

# ---------- Judul dokumen HTML
rep("""<title>Laporan Proyek UAS — Marriott Bonvoy AI Lost &amp; Found Matching System</title>""",
    """<title>Menemukan Kembali yang Hilang — Laporan Proyek Marriott Bonvoy AI Lost &amp; Found Matching System</title>""")

p.write_text(s, encoding="utf-8")
print("applied blocks:", n_ok, "| missing:", n_miss)
