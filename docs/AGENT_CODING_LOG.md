# Lampiran A — Log Coding Agent (OpenCode + DeepSeek V4.1 Flash)

Dokumen ini adalah bukti proses pengembangan aplikasi **Marriott Bonvoy AI Lost & Found Matching System** bersama AI coding agent. Seluruh sesi dilakukan di OpenCode (agen terminal interaktif) dengan model DeepSeek V4.1 Flash. Log disusun jujur berdasarkan urutan pekerjaan nyata: prompt penting, hasil, kendala, dan perbaikan.

## 1. Alur Kerja Singkat
1. **Inisialisasi & Audit (Phase 1)** — membaca PDF PRD v2.0 (14 halaman) dan soal UAS, mengaudit Supabase via pooler, memeriksa skema/RLS/Storage tanpa mengubah data.
2. **Perbaikan database** — migrasi aditif `001`–`007` (grant, trigger anti-eskalasi, policy storage, embedding cache, katalog guest).
3. **Membangun backend Flask** — 40+ endpoint REST, otorisasi role+properti, upload tervalidasi, notifikasi, audit log.
4. **AI service** — CLIP + multilingual Sentence Transformers, cosine + combined score, evaluasi berlabel.
5. **Frontend React TS Tailwind** — awalnya lengkap dengan dashboard, lalu **disederhanakan menjadi MVP** sesuai arahan pengguna: fokus lapor & cari barang hilang, tanpa dashboard.
6. **Seed data end-to-end** — 6 properti, 15 akun demo, 9 barang temuan, 10 laporan, 90 hasil matching, klaim & pengembalian nyata.
7. **Pengujian berulang** — pytest (unit + RLS/Storage) dan Playwright E2E Chrome; setiap bug diperbaiki lalu diuji ulang.
8. **Dokumentasi & luaran UAS** — README, guidebook (MD/HTML/PDF), laporan 15 halaman, slide presentasi PDF, log ini.

## 2. Prompt-Prompt Penting

| # | Prompt / Arahan (ringkas) | Hasil Utama |
|---|---|---|
| 1 | **Master Prompt UAS**: bangun "Marriott International – AI Lost & Found Matching System" sesuai PRD v2.0; stack React TS Tailwind, Flask, Supabase PostgreSQL/Auth/Storage, CLIP + multilingual ST, Playwright; mulai Phase 1 audit tanpa mengubah DB; kredensial DB diberikan. | Audit read-only: 9 tabel ada, semua RLS on, DB kosong; ditemukan 3 masalah kritis (profil bisa diedit sendiri untuk naik role, grant DML `authenticated` hilang, policy foto guest salah). Laporan `docs/PHASE1_AUDIT.md` + rencana migrasi. |
| 2 | "iya lanjut" (persetujuan rencana) | Migrasi `001`–`005` diterapkan; backend Flask, AI service (CLIP `clip-vit-base-patch32` + `paraphrase-multilingual-MiniLM-L12-v2`), frontend lengkap, skrip seed + 15 akun demo. |
| 3 | "kalo udah lesepreview di lokal" | Preview lokal `http://127.0.0.1:5173` dijalankan; seed & pengujian Playwright dilanjutkan hingga seluruh skenario lulus (19 skenario setelah penyederhanaan MVP; 20 pada iterasi awal sebelum dashboard dihapus); evaluasi AI (P@5 0.16, Recall@5 1.0, Top-1 1.0, FMR@high 0%). |
| 4 | "elevate desainnya… tambahkan foto Marriott… perbaiki user flow" | Foto hotel/kota dioptimasi (aset ±1,4 MB), landing + auth berfoto, hero banner tiap role, wizard lapor 3 langkah, quick demo login, perbaikan race login & fokus modal. |
| 5 | "buat websitenya lebih ringan… fokus ke MVP… jangan isikan dashboard di user" | Dashboard, analytics (Recharts), audit UI dihapus; route langsung ke halaman tugas (`/guest/reports`, `/hk/found`, `/admin/matches`, `/gm/properties`); bundle 1.016 kB → ±586 kB; 10 gambar. |
| 6 | "alurnya jangan terlalu rumit… lebih futuristic elegant dan luxury… icon bergerak" | Klaim langsung pada kandidat belum ditolak; tahap *Preparing* opsional; *Returned to Guest* otomatis `closed`; HUD grid, aurora, orbit ring, holo-frame, partikel, marquee, ikon beranimasi. |
| 7 | "tolong benerin ini pas ngetik ga bisa langsung 1 kalimat… cek semua sistem" | Akar masalah: effect `Modal` memanggil `panelRef.focus()` tiap render karena `onClose` masuk dependency → fokus pindah tiap ketikan. Diperbaiki dengan `onCloseRef`, effect hanya saat `open` berubah; ditambah regression test `pressSequentially`. Log backend menemukan koneksi pooler basi → pool `max_idle=90s`, retry baca. |
| 8 | Fitur lanjutan ("maksimalkan fitur, persingkat tahapan, futuristic") | Fitur **Cari Barang Temuan** (`/guest/search` + `/api/found-catalog`), prefill wizard dari katalog, modal klaim admin bisa langsung menetapkan status pengembalian (Ready/Shipped), quick fill catatan. |
| 9 | "isikan logo marriott bonvoy" | Wordmark Marriott vektor (Wikimedia Commons) dibuat 3 varian warna + lockup "BONVOY"; dipasang di landing, auth, sidebar, loader, cover guidebook. |
| 10 | "guide booknya jadiin pdf" + "sesuaikan dengan soal UAS" | Guidebook MD/HTML/PDF (10 halaman); laporan UAS 15 halaman + lampiran, slide presentasi, screenshot aplikasi, log ini. |

## 3. Kendala Nyata & Solusi (Bukti Iterasi)

| # | Kendala | Temuan / Akar Masalah | Solusi yang Diterapkan |
|---|---|---|---|
| 1 | Koneksi host `db.<ref>.supabase.co` gagal | Host hanya IPv6; tidak ada rute dari mesin | Pakai session pooler region `aws-0-eu-west-1.pooler.supabase.com` |
| 2 | Password DB di prompt masih placeholder `[YOUR-DATABASE-PASSWORD]` | Kredensial belum lengkap | Meminta kredensial; disimpan di `.env` (gitignored) |
| 3 | Semua rute API 405 | `register_blueprint(url_prefix="/api")` menimpa prefix blueprint | Gabungkan prefix: `"/api" + (bp.url_prefix or "")` |
| 4 | POST laporan/barang temuan 500 | `require_fields` belum diimpor | Import diperbaiki + pemeriksaan statis `pyflakes` |
| 5 | AI matching 500 `Object of type UUID is not JSON serializable` | ID kandidat dari psycopg berupa `UUID` | Serialisasi `str(id)` sebelum kirim ke AI service |
| 6 | Guest tidak bisa lihat foto found item pada kartu kandidat | Policy storage hanya staff/GM | Migrasi `006` (guest boleh lihat foto kandidat match-nya) lalu `007` (guest boleh lihat foto barang tersedia di katalog) |
| 7 | Login sesekali menggantung ±30 detik | `loadMe()` memanggil `getSession()` di dalam callback `onAuthStateChange` → deadlock `navigator.locks` | Token provider membaca `sessionRef`; `loadMe` ditunda `setTimeout(…,0)` |
| 8 | Pengguna terlempar ke dashboard ±4 detik setelah pindah halaman | `navigate('/')` manual di LoginPage berbenturan dengan `<Navigate>` | Hapus navigate manual; redirect sepenuhnya lewat state `user` |
| 9 | Tidak bisa mengetik satu kalimat di modal (harus klik tiap kata) | Effect `Modal` bergantung pada `onClose` (fungsi baru tiap render) → `panelRef.focus()` tiap ketikan | `onCloseRef` + dependency `[open]`; regression test `pressSequentially` |
| 10 | Modal terpotong saat halaman sedang di-scroll | Wrapper halaman `animate-fade-up` (fill-mode both) menyisakan `transform` → `position: fixed` relatif ke wrapper | Ganti ke `animate-fade-in` (tanpa transform menetap) + reset `overlay.scrollTop = 0` saat modal dibuka |
| 11 | `/api/me` sesekali 500 `server closed the connection unexpectedly` | Pooler menutup koneksi pool yang idle terlalu lama | Pool `min_size=0, max_idle=90s, max_lifetime=900s`; retry baca sekali untuk `OperationalError` |
| 12 | Daftar akun gagal "email rate limit exceeded" | SMTP bawaan Supabase dibatasi per jam | Pesan error diperjelas di UI; akun dikonfirmasi manual via SQL untuk demo; guidebook menyarankan SMTP sendiri/nonaktifkan konfirmasi |
| 13 | Filter cepat di My Reports menampilkan hasil lama | Respons lambat datang tidak berurutan menimpa yang baru | `requestSeq` ref — hanya respons terbaru diterapkan |
| 14 | Tautan sidebar "Record Found Item" tidak membuka modal saat sudah di `/hk/found` | Effect hanya jalan saat mount (`[]`) | Effect bereaksi terhadap query param `?new=1` |
| 15 | Halaman terasa lambat 5–10 detik | Latensi pooler ±0,8 dtk/query | Prefetch embedding, batch upsert, batch signed URL, skeleton loading; catatan region untuk produksi |
| 16 | Recharts & dashboard membuat bundle besar | 1.016 kB JS | Hapus dashboard/analytics/Recharts → ±586 kB JS; kompresi gambar 4,9 MB → 1,4 MB |
| 17 | Seed gambar tidak semantik (fallback Wikimedia) | Rate limit API Commons | Kurasi aset dari Unsplash CDN (hero & kota), seed gambar Wikimedia untuk item demo |

## 4. Bukti Pengujian Otomatis
- `pytest tests/backend tests/security -q` → **32 passed** (15 unit scoring + 17 RLS/Storage).
- `npx playwright test` → **19 passed** (auth, guest, housekeeping, admin, global manager, responsive).
- `npx tsc --noEmit && npm run build` → lulus; bundle ±586 kB (gzip ±157 kB).
- Evaluasi AI (`ai-service/evaluation/evaluate.py`) → Top-1 1.00, Recall@5 1.00, Precision@5 0.16 (maks 0.20), FMR@high 0%, FMR@medium 1.22% (90 pasangan berlabel).
- Health check: backend ok, database true, AI models loaded, frontend 200.

## 5. Prompt Contoh yang Diberikan ke Agent (verbatim ringkas)
- *"Mulai dengan PHASE 1: Audit seluruh project dan database yang sudah tersedia. Jangan langsung melakukan perubahan database atau deployment sebelum audit selesai."*
- *"buat websitenya lebih ringan dan tidak terlalu kompleks karena hanya untuk mereport barang temuan dan barang hilang elevate desain dan uservlow jangan isikan dashboard di user fokus ke mvp nya yaitu sistem mencari barang hilang"*
- *"tolong benerin ini pas ngetik ga bisa langsung 1 kalimat harus satu kata pencet lagi, dan tolong cek agar semua sistem berjalan lancar"*
- *"maksimalkan fiturnya, persingkat semua tahapan, elevate desainnya agar lebih futuristic elegant dan luxury, tambahkan banyak desain dan icon bergerak dinamis"*
- *"isikan logo marriott bonvoy di dalam website"*

## 6. Catatan Kejujuran Proses
- Seluruh kode dihasilkan melalui iterasi prompt–implementasi–uji–perbaikan bersama agent; setiap perubahan diverifikasi dengan test nyata (bukan asumsi).
- Data pelanggan nyata tidak pernah digunakan; semua nama/email/telepon adalah dummy `@marriott-demo.test`.
- Kredensial (password DB, publishable key) hanya tersimpan di `.env` lokal yang masuk `.gitignore`; frontend hanya memuat publishable key.
- Logo Marriott diambil dari Wikimedia Commons untuk keperluan akademik dengan disclaimer bukan sistem resmi Marriott.
