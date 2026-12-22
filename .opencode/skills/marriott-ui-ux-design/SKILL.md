---
name: marriott-ui-ux-design
description: Design system & UI/UX guidelines for the Marriott AI Lost & Found web app (navy/gold luxury hospitality, Tailwind tokens, reusable components, accessibility, responsive rules). Use when building or reviewing any frontend screen.
---

# Marriott Lost & Found — UI/UX Design System

## Brand tokens (tailwind.config.js)
- Primary Dark Navy `#14263D` (`navy-900`), hover `navy-800`.
- Accent Gold `#B9975B` (`gold-500`), light `gold-50`, dark `gold-800`.
- Background `#F2F4F7` (`canvas`), Text `#1F2937` (`ink`).
- Typography: `font-sans` Inter for UI, `font-display` Playfair Display only for page/dashboard titles and brand.
- Radius: cards `rounded-2xl`, inputs/buttons `rounded-lg`, modals `rounded-2xl`, badges `rounded-full`.
- Shadows: `shadow-card` for cards, `shadow-lifted` for modals/toasts/dropdowns.

## MVP scope (keep it light)
- Tidak ada dashboard statistik/analytics/charts di area pengguna. Fokus: lapor barang hilang/temuan → AI matching → klaim → pengembalian.
- Setiap halaman tugas memakai satu `HeroBanner` ringkas berfoto (aset di `frontend/public/images/`, total ±1,4 MB) + konten tugas; hindari menumpuk banyak kartu statistik.
- Loading tabel memakai `TableSkeleton`; bundle JS target < 650 kB (saat ini ±586 kB, gzip ±157 kB) — jangan menambah library chart/berat tanpa persetujuan.

## Rules
1. Reuse components from `frontend/src/components/ui.tsx` (Button, Field, Input, Select, Textarea, Card, CardHeader, Badge, Modal, Pagination, StatCard, ScoreBar, ImageUpload, EmptyState, ErrorState, LoadingBlock, PageHeader, DetailRow). Do not invent one-off styling for the same element.
2. Never use raw hex colors in JSX; use Tailwind tokens (`navy-*`, `gold-*`, `slate-*`, `emerald-*`, `red-*`, `amber-*`).
3. Every data page must implement four states: loading (`LoadingBlock`), error (`ErrorState` with retry), empty (`EmptyState` with action), and data.
4. Forms: label + `htmlFor`, inline error text with `role="alert"`, `invalid` prop on inputs, disable/loading submit button, client-side validation mirroring backend (dates not in the future, image ≤ 5 MB JPEG/PNG/WEBP, min lengths).
5. Accessibility: visible focus ring (`ring-gold-500`), semantic headings h1→h3, `aria-label` on icon buttons, modal has `role="dialog"`, `aria-modal`, Escape to close, keyboard reachable ImageUpload.
6. Responsive: mobile-first; sidebar is a drawer under `lg`; tables live in `overflow-x-auto` with `min-w-*`; never allow body horizontal scroll.
7. Tone: professional, calm, concise English UI labels with Indonesian helper copy where the PRD describes guest-facing guidance.
8. Status colors via helper functions in `src/lib/format.ts` (`reportStatusTone`, `foundStatusTone`, `claimStatusTone`, `returnStatusTone`, `matchLevelTone`, `reviewTone`) — do not hardcode badge colors.
9. Do not add decorative gradients beyond the navy hero/auth panel and gold accents. Keep one accent (gold) per screen for primary action.
