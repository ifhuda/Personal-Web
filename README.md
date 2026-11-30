# Portfolio — Ahmad Saiful Huda

Website portofolio statis (React 19 + Vite 8 + Tailwind 4, prerendered) dengan dashboard CMS di `/admin` yang menyimpan konten langsung ke repository GitHub ini. Di-host di Vercel: **https://porto.gaptech.cloud**

- **Website publik**: HTML statis hasil prerender untuk setiap halaman. Tidak ada database, tidak ada server yang terus berjalan. SEO lengkap (meta, Open Graph, Twitter Card, JSON-LD Person, canonical, sitemap, robots).
- **Admin / CMS**: aplikasi React terpisah di `/admin`. Login aman, CRUD semua konten, upload gambar & PDF, preview sebelum publish.
- **Penyimpanan**: file JSON di `data/` dan aset di `public/uploads/`. Setiap simpan = 1 commit GitHub → Vercel build ulang otomatis.

Dokumen lain:
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): setup Vercel, token GitHub, environment variables, domain.
- [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md): cara memakai dashboard.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): arsitektur, keamanan, keputusan teknis, catatan migrasi.

## Alur kerja

```
Admin (browser) ──HTTPS──▶ /api/* (Vercel Functions)
                              │  1. cek session cookie + CSRF + origin
                              │  2. validasi zod (shared/schema.js)
                              │  3. GitHub Contents API (token hanya di server)
                              ▼
                         GitHub repo ──push──▶ Vercel build
                                                 │ validate-content → vite build (site)
                                                 │ → vite build (admin) → prerender
                                                 ▼
                                           dist/ statis di CDN
```

## Struktur

```
api/                 Vercel Serverless Functions (Node 26)
  _lib/              helper privat (tidak menjadi endpoint): env, http, session,
                     password (scrypt), ratelimit, storage (GitHub/local), files (validasi upload)
  auth/              login, logout, session, github (OAuth start), callback
  content.js         GET/PUT konten JSON (dengan SHA locking)
  upload.js          upload gambar/PDF
  media.js           daftar, preview, hapus file upload
  overview.js        riwayat commit + status deployment
data/                konten website (JSON) — diedit lewat CMS
public/uploads/      gambar & PDF (projects, certificates, profile, cv, docs, site)
shared/              schema.js (validasi zod), constants.js, public-content.js
src/site/            website publik (App, pages, components, entry-server untuk prerender)
src/admin/           dashboard CMS
src/styles/site.css  design tokens (dark/light) + Tailwind
admin/index.html     entry HTML admin
scripts/             prerender, content-plugin (virtual:content), validate-content,
                     dev server, api-server, hash-password, vercel-ignore.sh
tests/               test API end-to-end + adapter GitHub (node:test)
vercel.json          build, routing, header keamanan, cache
eslint.config.js     ESLint 10 flat config (aturan React Hooks terbaru)
```

## Menjalankan secara lokal

Butuh Node.js 26 (sesuai `engines` di package.json dan pengaturan Vercel).

```bash
npm ci
cp .env.example .env.local
# isi minimal: SESSION_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD_HASH, BASE_URL=http://localhost:5173
# untuk mencoba CMS tanpa token GitHub, tambahkan: CONTENT_BACKEND=local
npm run hash-password       # buat ADMIN_PASSWORD_HASH
npm run dev                 # site: http://localhost:5173  admin: http://localhost:5173/admin
```

Dengan `CONTENT_BACKEND=local`, CMS menulis langsung ke `data/` dan `public/uploads/` di folder ini (mode ini otomatis ditolak di Vercel).

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Vite (site + admin) + API lokal di :3001 |
| `npm run build` | validasi konten → build site → build admin → prerender + sitemap |
| `npm run preview` | menyajikan `dist/` |
| `npm test` | 21 test: auth, CSRF, rate limit, konflik, upload berbahaya, path traversal, adapter GitHub |
| `npm run lint` | ESLint |
| `npm run check` | validasi `data/*.json` saja |
| `npm run hash-password` | buat hash scrypt untuk `ADMIN_PASSWORD_HASH` |

## Environment variables

Lihat [.env.example](.env.example) untuk daftar lengkap dan penjelasannya. Ringkasan:

| Variabel | Wajib | Keterangan |
|---|---|---|
| `BASE_URL` | ya | `https://porto.gaptech.cloud` |
| `SESSION_SECRET` | ya | ≥ 32 karakter acak |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | salah satu metode login | password login (hash scrypt) |
| `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`, `ADMIN_ALLOWED_USERS` | salah satu metode login | login via GitHub |
| `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH` | ya | penyimpanan konten |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | disarankan | rate limit lintas instance |
| `SESSION_TTL_HOURS`, `ADMIN_EXTRA_ORIGINS` | tidak | opsional |

## Keamanan (ringkas)

- Token GitHub hanya ada di environment Vercel; tidak pernah dikirim ke browser. Folder `api/` tidak ikut bundle Vite.
- Session: cookie `__Host-` HttpOnly, Secure, SameSite=Strict, ditandatangani HMAC-SHA256, kedaluwarsa 8 jam.
- CSRF: cek Origin + token per-session di header `X-CSRF-Token` untuk semua request yang mengubah data.
- Password: scrypt (N=32768) + perbandingan waktu-konstan; username salah dan password salah memberi respons identik.
- Brute force: 5 percobaan / 15 menit per IP + batas global 30/jam.
- Semua input divalidasi zod di server; link hanya `http(s)://`; konten dirender tanpa `innerHTML` (anti-XSS).
- Upload: allow-list ekstensi per folder, cek magic bytes (SVG/HTML yang di-rename ditolak), maks 3 MB, nama file diacak.
- Path allow-list: API hanya bisa menyentuh 8 file `data/*.json` dan `public/uploads/<jenis>/<nama>`.
- Konflik: setiap simpan membawa SHA file; jika berubah di tempat lain → 409, tidak ada tulisan yang menimpa diam-diam.
- Header: CSP ketat, HSTS, nosniff, frame-ancestors self, `noindex` untuk `/admin`.

Detail di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
