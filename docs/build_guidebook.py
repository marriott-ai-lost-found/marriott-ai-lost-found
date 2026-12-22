"""Konversi docs/GUIDEBOOK.md menjadi docs/GUIDEBOOK.html berdesain Marriott (navy/gold), siap dibaca & di-print ke PDF."""
from __future__ import annotations

from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent
md_text = (ROOT / "GUIDEBOOK.md").read_text(encoding="utf-8")
_md = markdown.Markdown(extensions=["tables", "fenced_code", "toc", "sane_lists"], extension_configs={"toc": {"title": "", "toc_depth": "2-3"}})
body = _md.convert(md_text)
# Markdown 'toc' extension menaruh HTML daftar isi di properti .toc (tanpa wrapper <div class="toc">)
toc_html = getattr(_md, "toc", "") or ""
toc_html = toc_html.replace('<div class="toc">', "").replace("</div>", "", 1) if toc_html.startswith('<div class="toc">') else toc_html

CSS = """
:root{--navy:#14263D;--navy2:#0C1828;--gold:#B9975B;--gold2:#D5BB85;--bg:#F2F4F7;--ink:#1F2937;--muted:#64748B;--line:#E2E8F0}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Segoe UI',system-ui,-apple-system,Arial,sans-serif;line-height:1.68;font-size:15px}
.cover{position:relative;overflow:hidden;background:linear-gradient(120deg,var(--navy2) 0%,var(--navy) 55%,#223755 100%);color:#fff;padding:64px 8vw 56px}
.cover::after{content:"";position:absolute;right:-120px;top:-120px;width:420px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(185,151,91,.45),transparent 65%)}
.brand{display:flex;align-items:center;gap:14px;position:relative;z-index:1}
.brand .m{width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#D5BB85,#9E7C45);color:var(--navy2);display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-size:28px;font-weight:700;box-shadow:0 10px 30px rgba(185,151,91,.4)}
.brand b{display:block;font-family:Georgia,serif;font-size:22px;letter-spacing:.5px}
.brand small{display:block;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:var(--gold2)}
.cover h1{font-family:Georgia,'Times New Roman',serif;font-weight:600;font-size:clamp(34px,5vw,56px);line-height:1.08;margin:56px 0 14px;max-width:820px;position:relative;z-index:1}
.cover h1 em{color:var(--gold2)}
.cover p{max-width:680px;color:#DCE5F0;font-size:16px;position:relative;z-index:1;margin:0}
.cover .chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px;position:relative;z-index:1}
.chip{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);backdrop-filter:blur(6px);padding:7px 14px;border-radius:999px;font-size:12px;color:#fff}
.chip b{color:var(--gold2)}
.wrap{max-width:1120px;margin:0 auto;padding:34px 20px 70px;display:grid;grid-template-columns:262px 1fr;gap:34px;align-items:start}
nav.toc{position:sticky;top:18px;background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px 18px 14px;box-shadow:0 6px 24px -12px rgba(20,38,61,.18);max-height:calc(100vh - 36px);overflow:auto;font-size:13px}
nav.toc .toctitle{font-family:Georgia,serif;font-size:17px;color:var(--navy);margin:0 0 8px;font-weight:700}
nav.toc ul{list-style:none;margin:0;padding-left:12px}
nav.toc>ul{padding-left:0}
nav.toc li{margin:4px 0}
nav.toc a{color:#334155;text-decoration:none;display:block;padding:2px 0;border-left:0}
nav.toc a:hover{color:var(--gold)}
nav.toc>ul>li>a{font-weight:600;color:var(--navy)}
article{background:#fff;border:1px solid var(--line);border-radius:22px;padding:34px 38px 46px;box-shadow:0 10px 36px -18px rgba(20,38,61,.22);min-width:0}
h2{font-family:Georgia,serif;font-size:26px;color:var(--navy);margin:44px 0 12px;padding-bottom:10px;border-bottom:2px solid #F1E7D3;scroll-margin-top:16px}
h2:first-of-type{margin-top:4px}
h3{font-size:18px;color:var(--navy);margin:26px 0 8px}
h4{font-size:15px;color:#223755;margin:18px 0 6px}
p{margin:9px 0}
a{color:#9E7C45}
hr{border:none;border-top:1px solid var(--line);margin:30px 0}
strong{color:#0F1E33}
ul,ol{padding-left:22px}
li{margin:4px 0}
code{background:#F1F5F9;border:1px solid #E2E8F0;border-radius:6px;padding:1px 6px;font-size:.88em;color:#0F1E33;font-family:Consolas,'Courier New',monospace}
pre{background:var(--navy2);color:#E6EEF8;border-radius:14px;padding:16px 18px;overflow:auto;font-size:12px;line-height:1.5;border:1px solid #1E3350}
pre code{background:none;border:none;color:inherit;padding:0;font-size:inherit}
table{width:100%;border-collapse:collapse;margin:12px 0 18px;font-size:13.5px;display:block;overflow-x:auto}
thead{background:linear-gradient(180deg,#F8FAFC,#F1F5F9)}
th{text-align:left;padding:9px 12px;color:var(--navy);font-size:12px;text-transform:uppercase;letter-spacing:.04em;border-bottom:2px solid var(--line);white-space:nowrap}
td{padding:9px 12px;border-bottom:1px solid #EEF2F6;vertical-align:top}
tbody tr:nth-child(even){background:#FAFBFD}
blockquote{margin:14px 0;padding:12px 16px;background:#FBF7EE;border-left:4px solid var(--gold);border-radius:0 12px 12px 0;color:#4A3B1F}
blockquote p{margin:0}
.footer{max-width:1120px;margin:0 auto;padding:0 20px 50px;color:var(--muted);font-size:12px;text-align:center}
@media(max-width:960px){.wrap{grid-template-columns:1fr;padding-top:20px}nav.toc{position:static;max-height:none}article{padding:24px 18px 34px}h2{font-size:22px}}
@media print{
  html,body{background:#fff !important;-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;font-size:11.6px;line-height:1.58}
  .cover{padding:42px 44px 36px !important;border-radius:0}
  .cover h1{font-size:36px !important;margin:34px 0 12px}
  .cover p{font-size:12.5px}
  .wrap{display:block !important;padding:0 44px 12px !important;max-width:none}
  nav.toc{display:none !important}
  article{border:none !important;box-shadow:none !important;padding:14px 0 0 !important;border-radius:0}
  h2{font-size:19px !important;margin:26px 0 8px !important;break-after:avoid;page-break-after:avoid}
  h3{font-size:14.5px !important;margin:16px 0 6px !important;break-after:avoid}
  h4{font-size:12.5px !important;margin:12px 0 4px !important;break-after:avoid}
  p{margin:5px 0}
  li{margin:2px 0}
  table{display:table !important;width:100% !important;overflow:visible !important;font-size:9.6px !important;margin:8px 0 12px;break-inside:auto;page-break-inside:auto}
  thead{display:table-header-group}
  tr{break-inside:avoid;page-break-inside:avoid}
  th{padding:5px 7px !important;font-size:8.8px !important;white-space:normal}
  td{padding:5px 7px !important}
  pre{font-size:9px !important;padding:10px 12px !important;break-inside:avoid;page-break-inside:avoid;white-space:pre-wrap;word-break:break-word}
  code{font-size:.9em}
  blockquote{padding:8px 12px;margin:8px 0;break-inside:avoid}
  hr{margin:18px 0}
  a{color:#9E7C45;text-decoration:none}
  .footer{display:none}
}
"""

html = f"""<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Guidebook — Marriott AI Lost & Found Matching System</title>
<style>{CSS}</style>
</head>
<body>
<header class="cover">
  <div class="brand"><span style="display:flex;flex-direction:column;gap:6px"><img src="../frontend/public/images/marriott-wordmark-gold.svg" alt="Marriott Bonvoy" style="height:36px;width:auto" /><span style="font:600 10px 'Segoe UI',Arial,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:#D5BB85">Bonvoy · Lost &amp; Found AI</span></span></div>
  <h1>Guidebook Pengguna &amp; Petugas<br/><em>Lapor. Dicocokkan AI. Diambil kembali.</em></h1>
  <p>Panduan lengkap alur, fitur, dan langkah operasional untuk Guest (User), Housekeeping, Admin, dan Global Manager. Academic prototype untuk UAS AI dalam Bisnis — bukan sistem resmi Marriott International.</p>
  <div class="chips"><span class="chip"><b>Guest</b> · lapor &amp; klaim</span><span class="chip"><b>Housekeeping</b> · catat barang temuan</span><span class="chip"><b>Admin</b> · verifikasi &amp; pengembalian</span><span class="chip"><b>Global Manager</b> · properti &amp; akses</span></div>
</header>
<div class="wrap">
  <nav class="toc"><div class="toctitle">Daftar Isi</div>{toc_html}</nav>
  <article>{body}</article>
</div>
<footer class="footer">Marriott International – AI Lost &amp; Found Matching System · Guidebook v1.0 · Academic Prototype · UAS AI dalam Bisnis</footer>
</body>
</html>
"""

out = ROOT / "GUIDEBOOK.html"
out.write_text(html, encoding="utf-8")
print("wrote", out, len(html), "chars")
