# Arsitektur, keamanan & catatan migrasi

## 1. Audit situs lama (branch `main`, sebelum redesign)

| Temuan | Dampak |
|---|---|
| `node_modules/` (±9.600 file) dan `dist/` di-commit ke git | Repo bengkak, clone lambat, build artefak basi ikut ter-deploy |
| Dua `Field.json` berbeda (`src/Data` dan `public/assets/Data`); sebagian komponen membaca yang satu, sebagian yang lain | Konten tidak konsisten antar section |
| Seluruh konten dimuat dengan `fetch` di browser setelah halaman terbuka | HTML kosong untuk mesin pencari & preview link (SEO buruk) |
| Library AOS dan ikon Iconify dimuat dari CDN pihak ketiga (unpkg, api.iconify.design) saat runtime | Lambat, bergantung pada pihak ketiga, tidak bisa CSP ketat |
| Google Fonts via `@import` di CSS | Render-blocking |
| Gambar PNG mentah 24 MB, foto profil 1,7 MB (3024×4032) | Halaman berat |
| `skripsi.png` dan `mbkm.png` direferensikan tapi tidak ada | Gambar rusak di situs live |
| Semua sertifikat bertanggal "20 Juni 2022" dan expired "20 Juni 2026" (placeholder) | Data salah; BNSP CNA sebenarnya terbit 25 Agu 2023 |
| Tiga link project menunjuk ke `https://drive.google.com/` (root) | Link palsu |
| Navigasi memakai offset piksel hardcoded (`scrollTo(660)`) | Rusak di ukuran layar lain |
| `"experience": 1` hardcoded | Tidak akurat |
| Typo: Portofolio, Decored, Availbility, Merderka, Enginner, Implementasion | Kesan tidak teliti |
| Link GitHub ke akun lama `mon-adm0n` | Mengarah ke akun yang tidak dipakai |
| Tidak ada meta description, Open Graph, sitemap, robots, 404 | SEO & share preview kosong |

## 2. Keputusan teknis

| Keputusan | Alasan |
|---|---|
| React 19, react-router 8, Vite 8, Tailwind 4, zod 4, lucide 1, ESLint 10, Node 26 | Versi stabil terbaru (upgrade November 2026). `npm audit` → 0 vulnerabilities, termasuk dependency build. Lihat §7 |
| Prerender sendiri (`renderToString` + `StaticRouter`) alih-alih framework SSG | 30 baris skrip, tanpa dependency baru, kompatibel penuh dengan Vite |
| Konten di-bundle saat build via `virtual:content` | Tidak ada fetch runtime; project berstatus draft dibuang di tahap ini sehingga tidak pernah sampai ke browser |
| Build site & admin terpisah | Pengunjung tidak mengunduh satu byte pun kode admin (site 80 KB gzip, admin 141 KB hanya di `/admin`) |
| Tanpa Framer Motion | Satu animasi terorkestrasi (diagram topologi di hero) cukup dengan CSS; hemat ±40 KB |
| Tanpa Octokit / React Hook Form | `fetch` + helper kecil sudah cukup; lebih sedikit dependency untuk diaudit |
| Archivo variable font self-hosted | Sumbu lebar (wdth) jadi identitas tipografi; tanpa request ke Google |
| GitHub Contents API (bukan Git Data API) | Satu file per commit sudah cukup karena upload dan konten dipisah (lihat §4) |
| Session stateless (cookie bertanda tangan) | Tidak perlu database/Redis untuk sesi |

## 3. Model konten

`shared/schema.js` adalah satu-satunya definisi bentuk data, dipakai di tiga tempat: validasi API sebelum commit, validasi form admin, dan `scripts/validate-content.mjs` yang berjalan sebelum setiap build (commit JSON yang rusak membuat build gagal → situs lama tetap live).

| File | Isi |
|---|---|
| `data/profile.json` | nama, title, headline, intro, about, foto, availability, focus, strengths, contact, socials |
| `data/projects.json` | `categories[]`, `items[]` (slug, status draft/published, featured, order, galeri, challenge/solution/result) |
| `data/experience.json` | `items[]` (startDate/endDate `YYYY-MM`, endDate kosong = sekarang) |
| `data/clients.json` | `items[]` proyek klien (client, work, type, technologies) |
| `data/skills.json` | `categories[]` (ikon, order), `items[]` (level 1–4) |
| `data/certifications.json` | `items[]` (type certification/training/achievement, expiry, credentialId, verifyUrl, featured) |
| `data/education.json` | `items[]` |
| `data/settings.json` | SEO, tema, section on/off, footer, daftar CV + CV aktif |

## 4. Alur penyimpanan & konflik

1. Admin membuka dashboard → `GET /api/content?file=all` membaca 8 file dari GitHub beserta SHA-nya.
2. Simpan → `PUT /api/content { file, data, sha }`.
3. Server: verifikasi session + CSRF + origin → validasi zod → baca SHA terbaru → jika berbeda dari yang dikirim → **409** + versi terbaru.
4. Di browser, setiap aksi dinyatakan sebagai fungsi perubahan (mis. "ganti item X"). Pada 409, jika item yang sama **tidak** diubah pihak lain, perubahan diterapkan ulang di atas versi terbaru dan disimpan otomatis. Jika item yang sama berubah, pengguna diminta meninjau — tidak ada yang tertimpa diam-diam.
5. Upload: `POST /api/upload` → file disimpan dengan nama acak (`nama-a1b2c3.webp`) sehingga tidak pernah menimpa file lain. Commit diberi tag `[cms-upload]`; `scripts/vercel-ignore.sh` membuat Vercel melewati build untuk commit ini. File ikut live pada build berikutnya (saat konten disimpan).

## 5. Keamanan

| Ancaman | Mitigasi |
|---|---|
| Token GitHub bocor ke browser | Token hanya di env Vercel; `api/` tidak di-bundle Vite; tidak ada endpoint yang mengembalikan env |
| Akses tanpa login | Setiap endpoint memanggil `requireAdmin`; halaman `/admin` sendiri tidak berisi data atau rahasia |
| Pencurian sesi via XSS | Cookie HttpOnly; CSP `script-src 'self'`; konten dirender sebagai teks (tanpa `innerHTML`); JSON-LD di-escape |
| CSRF | SameSite=Strict + cek `Origin`/`Referer` + token CSRF per sesi (perbandingan waktu-konstan) |
| Brute force | 5/15 menit per IP, 30/jam global, scrypt per percobaan; Upstash untuk penghitung bersama |
| Enumerasi username | Respons & waktu identik untuk username/password salah (scrypt tetap dijalankan) |
| Sesi kedaluwarsa / dipalsukan | HMAC-SHA256 + `exp`; diuji di `tests/api.test.mjs` |
| Path traversal / tulis file sembarang | Allow-list: hanya 8 path `data/*.json` dan `public/uploads/<jenis>/<nama aman>`; `..`, `\`, `//` ditolak; diuji |
| Upload berbahaya | Allow-list ekstensi per jenis, cek magic bytes, SVG/HTML ditolak, maks 3 MB, preview media disajikan dengan CSP `sandbox` |
| Link `javascript:` | Semua URL wajib `http(s)://` (zod) |
| Clickjacking | `X-Frame-Options: SAMEORIGIN`, `frame-ancestors 'self'` |
| Mode lokal terbawa ke produksi | `CONTENT_BACKEND=local` ditolak jika `VERCEL` terdeteksi |
| File sensitif terpublikasi | `.env*` di `.gitignore`; API tidak bisa menulis di luar allow-list; `/admin` & `/api` di-disallow di robots |

**Batasan yang jujur:**
- Tanpa Upstash, rate limit berlaku per instance serverless. Penyerang yang tersebar bisa mencoba lebih banyak; scrypt + batas global mengurangi, tidak menghilangkan. Pasang Upstash (gratis) atau gunakan login GitHub OAuth (dilindungi 2FA GitHub).
- Session stateless tidak bisa dicabut satu per satu; cabut semua dengan mengganti `SESSION_SECRET`.
- Belum ada 2FA untuk login password. Jika ingin 2FA, gunakan GitHub OAuth.

## 6. Catatan migrasi

- Semua gambar lama dikonversi ke WebP (24 MB → ±2,3 MB) dan dipindah ke `public/uploads/`. File asli tetap ada di riwayat git dan branch `main`.
- Foto profil di-crop persegi 800×800 (45 KB).
- `IDN-NetworkAdministrator.png` ternyata duplikat sertifikat "Jaringan Komputer Dasar" — tidak dimigrasi terpisah.
- Data experience & education diambil dari `resume.pdf` (Agustus 2024) karena JSON lama tidak memilikinya.
- Tanggal & credential ID sertifikat dibaca ulang dari gambar sertifikat.
- Deskripsi project diterjemahkan ke bahasa Inggris agar satu bahasa dengan seluruh situs.
- `/assets/pdf/resume.pdf` (link lama) di-redirect ke `/cv.pdf`.

### Pembaruan November 2026
- Konten disesuaikan dengan CV November 2026: posisi full-time sejak Februari 2025 (nama perusahaan sengaja tidak ditampilkan), freelance 2023–2025, 9 proyek klien (koleksi baru `clients`), pendidikan S1 saja.
- Sertifikasi Fortinet FCSS, FCP, FCA dan FCF (berlaku s.d. Juni 2027) ditambahkan sebagai sertifikasi utama (`featured`). BNSP CNA dan tiga sertifikat ID-Networkers yang sudah kedaluwarsa dihapus; versi lamanya tetap ada di riwayat git.
- Proyek "SD-WAN over IPsec" diperkaya dari deck dokumentasi (requirement, solusi, galeri slide, tautan PDF).
- Kode beranda dipecah per section di `src/site/sections/`; urutan dan visibilitas diatur di `pages/Home.jsx` + Website settings.

## 7. Upgrade dependency (November 2026)

| Paket | Sebelum | Sesudah | Catatan migrasi |
|---|---|---|---|
| Node.js | 22.x | 26.x | `engines` di package.json; samakan Vercel → Settings → Node.js Version |
| react / react-dom | 18.3 | 19.3 | Tanpa perubahan API; react-dom 19 lebih besar (±66 KB gzip) |
| react-router | 7.18 | 8.5 | API yang dipakai tidak berubah |
| vite / @vitejs/plugin-react | 5.4 / 4.7 | 8.4 / 6.3 | `import.meta.dirname` menggantikan `__dirname` |
| tailwindcss | 3.4 | 4.3 | Konfigurasi pindah ke CSS (`@theme`, `@utility`) di `src/styles/site.css`; `tailwind.config.js` & `postcss.config.js` dihapus |
| lucide-react | 0.460 | 1.84 | Ikon brand dihapus upstream → `src/site/components/BrandIcons.jsx` |
| eslint | 8 | 10 | Flat config `eslint.config.js`; aturan React Hooks 7 (React Compiler-aware) |
| zod, @fontsource | terbaru | terbaru | — |

Perubahan kode karena aturan lint baru (tanpa mematikan aturan): `setState` di dalam effect diganti
state turunan / `useSyncExternalStore` (tema, deteksi hydration) / update setelah `await`; akses `ref`
saat render dipindah ke effect atau `useMemo`. Hasilnya lebih sedikit render ganda.

Library dipisah ke chunk `vendor` dan `icons` agar update konten dari CMS hanya membuat pengunjung
mengunduh ulang chunk aplikasi (±21 KB gzip); React tetap ter-cache.
