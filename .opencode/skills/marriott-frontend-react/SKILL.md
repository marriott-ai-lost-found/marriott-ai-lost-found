---
name: marriott-frontend-react
description: React + TypeScript + Tailwind frontend conventions for the Marriott Lost & Found app (Vite, routing, auth context, API client, role-based pages, error handling). Use when adding or changing frontend code.
---

# Frontend Conventions (React 18 + TypeScript + Vite + Tailwind 3)

- Entry: `frontend/src/main.tsx` → `BrowserRouter` → `ToastProvider` → `AuthProvider` → `App`.
- Auth: Supabase Auth via `src/lib/supabase.ts`; session & profile exposed by `useAuth()` in `src/context/AuthContext.tsx`. `api.ts` receives the access token through `setTokenProvider`.
- **Never** call Supabase tables directly for business data from the frontend. All data goes through the Flask API client `api.get/post/patch/del` in `src/lib/api.ts` (`VITE_API_BASE_URL=/api`, proxied by Vite to `http://127.0.0.1:5000`).
- Only `VITE_SUPABASE_URL` and the publishable/anon key live in `frontend/.env`. Never put service role secrets or DB URL here.
- Routing: `src/App.tsx`. Every private route is wrapped in `<ProtectedRoute roles={[...]}>`; role home mapping in `src/components/ProtectedRoute.tsx` (`homeForRole`).
- Layout: `src/components/layout/AppLayout.tsx` renders sidebar nav per role (`navForRole`), topbar with NotificationBell, and `<Outlet/>`.
- **MVP information architecture (tanpa dashboard):** `/guest` → `/guest/reports` (My lost reports), `/hk` → `/hk/found` (Found items), `/admin` → `/admin/matches` (AI matching results), `/gm` → `/gm/properties` (Property management). Menu hanya berisi tugas inti + Notifications. Jangan menambahkan kembali dashboard/analytics/charts (Recharts sudah dihapus) — fokus MVP: lapor barang hilang/temuan → AI matching → klaim → pengembalian.
- Halaman inti memakai `HeroBanner` berfoto (hero-resort/hero-lobby/hero-suite/hero-hotel-night/city image via `PropertyImage`); aset di `frontend/public/images/` (total ±1,4 MB, jangan tambah gambar besar tanpa optimasi).
- New page pattern: `useState` for data/loading/error → `useCallback(load)` → `useEffect(() => void load(), [load])`. For filter/search pages guard against stale responses with a request sequence ref (`requestSeq` di MyReports). Tampilkan `TableSkeleton` saat memuat tabel. Show toast via `useToast().push(message, 'success' | 'error' | 'info')`.
- Types live in `src/types/index.ts`. Formatting/labels/tone helpers in `src/lib/format.ts`.
- Shared components: `MatchCard` (AI candidate with score bars, review & claim actions), `ui.tsx` primitives. Shared pages live in `src/pages/shared/` (`FoundItems`, `Notifications`).
- Build check before claiming done: `npx tsc --noEmit` and `npm run build` in `frontend/`.
- Playwright uses the installed Chrome channel (`channel: 'chrome'`) — no browser download needed.
