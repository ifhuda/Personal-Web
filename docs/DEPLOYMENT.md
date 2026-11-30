# Panduan deployment (GitHub + Vercel + porto.gaptech.cloud)

Waktu: ±20 menit. Urutan ini penting: buat secret dulu, baru merge ke `main`.

## 1. Review dan merge branch

Semua pekerjaan ada di branch `redesign/v2`. Branch `main` (versi lama) tidak disentuh dan berfungsi sebagai backup.

1. Buka Pull Request `redesign/v2 → main` di GitHub, review.
2. **Jangan merge dulu.** Siapkan langkah 2–4, lalu merge di langkah 5.

Vercel otomatis membuat *Preview Deployment* untuk branch ini — pakai itu untuk mengecek tampilan sebelum merge.

## 2. Buat token GitHub (fine-grained, akses minimum)

GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.

- Token name: `porto-cms`
- Expiration: 1 tahun (pasang pengingat untuk rotasi)
- Repository access: **Only select repositories** → `ifhuda/Personal-Web`
- Repository permissions:
  - **Contents: Read and write** (wajib)
  - **Commit statuses: Read-only** (opsional — menampilkan status deployment di dashboard)
  - Selain itu: biarkan *No access*

Salin token (hanya tampil sekali).

> Kenapa bukan classic token? Classic token dengan scope `repo` bisa menulis ke **semua** repo Anda. Fine-grained token dibatasi ke satu repo dan satu jenis izin.

## 3. Buat password hash dan session secret

Di komputer Anda (folder repo):

```bash
npm ci
npm run hash-password
# ketik password (min 12 karakter) → salin baris ADMIN_PASSWORD_HASH=scrypt:...

node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
# → nilai SESSION_SECRET
```

## 4. Environment variables di Vercel

Vercel → project portofolio → **Settings → Environment Variables**. Tambahkan untuk environment **Production** (dan **Preview** jika ingin mencoba admin di preview deployment):

| Name | Value |
|---|---|
| `BASE_URL` | `https://porto.gaptech.cloud` |
| `SESSION_SECRET` | hasil langkah 3 |
| `ADMIN_USERNAME` | username pilihan Anda |
| `ADMIN_PASSWORD_HASH` | hasil langkah 3 (seluruh string `scrypt:...`) |
| `GITHUB_TOKEN` | token langkah 2 |
| `GITHUB_OWNER` | `ifhuda` |
| `GITHUB_REPO` | `Personal-Web` |
| `GITHUB_BRANCH` | `main` |

Untuk Preview environment, isi `GITHUB_BRANCH=redesign/v2` agar percobaan tidak menulis ke `main`. Origin preview (`*.vercel.app`) otomatis diizinkan lewat `VERCEL_URL`.

**Disarankan — rate limit bersama:** buat database gratis di https://upstash.com (Redis), lalu tambahkan `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`. Tanpa ini, batas percobaan login dihitung per instance serverless.

**Opsional — login dengan GitHub:** GitHub → Settings → Developer settings → OAuth Apps → New:
- Homepage URL: `https://porto.gaptech.cloud`
- Authorization callback URL: `https://porto.gaptech.cloud/api/auth/callback`

Tambahkan `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`, `ADMIN_ALLOWED_USERS=ifhuda`. Keuntungannya: 2FA GitHub ikut melindungi dashboard.

## 5. Build settings & merge

Semua pengaturan build ada di `vercel.json` (install `npm ci`, build `npm run build`, output `dist`, Node 22 dari `package.json`). Di Vercel → Settings → General, pastikan **Framework Preset = Other** dan kolom Build/Output tidak di-override manual. Di Settings → Git, **Ignored Build Step** biarkan kosong (sudah diatur `vercel.json`).

Merge PR ke `main`. Vercel akan build; log build harus menampilkan:

```
✔ profile ✔ projects ... ✔ settings
Prerendered 18 pages, sitemap.xml and robots.txt
```

## 6. Domain

Jika `porto.gaptech.cloud` sudah terpasang di project Vercel ini, tidak ada yang perlu diubah. Jika belum: Settings → Domains → Add `porto.gaptech.cloud`, lalu di DNS `gaptech.cloud` buat record `CNAME porto → cname.vercel-dns.com`.

## 7. Verifikasi setelah deploy

- [ ] `https://porto.gaptech.cloud/` tampil, tidak ada error di console browser.
- [ ] `/projects`, salah satu `/projects/<slug>`, `/resume`, dan URL asal-asalan (harus halaman 404).
- [ ] `/cv.pdf` dan `/assets/pdf/resume.pdf` (redirect lama) mengunduh CV.
- [ ] `/sitemap.xml` dan `/robots.txt`.
- [ ] Bagikan URL di LinkedIn Post Inspector / https://www.opengraph.xyz → gambar & judul muncul.
- [ ] `/admin` → login berhasil; password salah 6× → terkunci 15 menit.
- [ ] Ubah satu kata di Profile → Save → commit muncul di GitHub → ±1–2 menit kemudian live.
- [ ] Upload gambar project → commit bertanda `[cms-upload]` → **tidak** memicu deployment (terlihat "Ignored" di Vercel). Gambar live setelah konten disimpan.
- [ ] `curl -X PUT https://porto.gaptech.cloud/api/content` → `401`.

## Rotasi & pemulihan

- **Lupa password:** jalankan `npm run hash-password`, ganti `ADMIN_PASSWORD_HASH` di Vercel, redeploy.
- **Paksa logout semua sesi:** ganti `SESSION_SECRET`, redeploy.
- **Token bocor:** revoke di GitHub → buat token baru → ganti `GITHUB_TOKEN` → redeploy.
- **Konten rusak:** setiap perubahan adalah commit. Revert commit di GitHub → Vercel build ulang. Build juga gagal (dan situs lama tetap live) jika JSON tidak valid, karena `validate-content` berjalan sebelum build.
- **Kembali ke situs lama:** di Vercel → Deployments → pilih deployment lama → *Promote to Production*.

## Batasan yang perlu diketahui

- Upload maksimal 3 MB per file (batas body request Vercel 4.5 MB). Gambar besar otomatis dikecilkan ke WebP di browser sebelum diupload.
- Setiap simpan konten = satu build Vercel (±1 menit). Paket Hobby Vercel cukup untuk pemakaian portofolio normal.
- GitHub API: 5.000 request/jam per token — jauh di atas kebutuhan.
