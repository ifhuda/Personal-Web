# Panduan dashboard admin

Alamat: **https://porto.gaptech.cloud/admin**

## Cara kerja singkat

- Setiap tombol **Save** / **Add** / **Delete** = satu commit ke GitHub. Tidak ada draft tersimpan di browser.
- Setelah tersimpan, banner biru muncul: Vercel sedang build ulang. Perubahan biasanya live dalam 1–2 menit.
- Upload file langsung masuk ke repo, tetapi **baru tampil di website setelah Anda menyimpan konten** yang memakainya. Ini sengaja: upload tidak memicu build agar tidak boros.
- Sesi berakhir otomatis setelah 8 jam.

## Overview

Jumlah project, pengalaman, sertifikasi, skill; riwayat perubahan konten terakhir (dengan link ke commit); status deployment (Live / Deploying / Failed) jika token punya izin *Commit statuses*; tombol aksi cepat.

## Profile

Nama, title, foto, headline, introduction, about, availability (hijau/kuning/abu), focus areas, working style, kontak (email, telepon, WhatsApp), dan link sosial media.

- **Preview** menampilkan website lengkap dengan perubahan yang belum disimpan.
- **Save and publish** menyimpan; **Discard changes** membatalkan.
- Jika Anda pindah halaman dengan perubahan belum disimpan, akan muncul konfirmasi.
- Format teks panjang: baris kosong = paragraf baru; baris diawali `- ` = bullet.
- WhatsApp: hanya angka dengan kode negara (misalnya `6281234567890`). Kosongkan untuk menyembunyikan tombol.

## Projects

- Tabel dengan pencarian, filter kategori & status, pagination (10 per halaman).
- **Add project** → form lengkap: judul, alamat halaman (slug), kategori, tanggal, visibility (Published/Draft), featured, ringkasan, detail, teknologi (pisahkan koma), studi kasus (challenge/solution/result), thumbnail, galeri, link project & GitHub.
- **Draft** tersimpan di GitHub tetapi tidak muncul di website publik. Gunakan Preview → centang *Show draft projects* untuk melihatnya.
- **Featured**: tampil di bagian "Selected projects" di beranda (yang pertama dalam urutan jadi project utama besar).
- **Urutan**: panah ↑↓ di kiri, lalu **Save order**. Nonaktif saat search/filter aktif. Project baru otomatis di urutan teratas.
- **Categories**: panel di atas tabel. Tambah, ganti nama, ubah urutan, hapus (hanya jika tidak dipakai project).
- Hapus project meminta konfirmasi. Gambarnya tetap di Media library; hapus di sana jika tidak dipakai lagi.
- Mengganti slug memutus link lama yang sudah dibagikan — hindari setelah dipublikasikan.

## Client work

Daftar proyek klien (nama klien, pekerjaan, jenis pekerjaan, teknologi). Tampil di beranda dan di halaman resume. Cantumkan hanya klien yang boleh disebut secara publik.

## Experience, Certifications, Education, Skills

Pola sama dengan Projects (tabel, search, filter, tambah/edit di modal, hapus dengan konfirmasi, urutan).

- Experience: kosongkan *End* untuk posisi yang masih berjalan (tampil "Present"). Responsibilities & achievements: satu per baris.
- Certifications: tipe Certification / Training / Achievement. Centang **Highlight** agar tampil sebagai kartu besar dengan gambar sertifikat; yang lain tampil di daftar ringkas. Isi *Expiry date* bila ada — website otomatis menandai **Expired**. Sertifikat bisa berupa gambar atau PDF.
- Skills: level 1–4 (Familiar → Advanced) ditampilkan sebagai bar sinyal. Kategori skill punya ikon.

## CV

- **Upload CV** (PDF, maks 3 MB) → ditanya apakah dijadikan CV aktif.
- **Set active**: CV yang diunduh pengunjung. Alamat **https://porto.gaptech.cloud/cv.pdf** selalu mengarah ke CV aktif — pakai link ini di LinkedIn/email.
- **Preview**, **Download**, **Delete** (CV aktif tidak bisa dihapus).

## Media library

Semua file di `public/uploads/`. Filter per folder atau **Unused** untuk melihat file yang tidak dipakai di konten mana pun. Hanya file *Unused* yang bisa dihapus.

## Website settings

Judul website, deskripsi SEO, keyword, alamat situs, favicon (PNG/ICO), gambar share (1200×630), tema default (Dark/Light/ikuti perangkat), warna aksen, tampil/sembunyikan section beranda, teks footer, tampilkan tanggal update terakhir.

## Jika muncul pesan…

| Pesan | Artinya / tindakan |
|---|---|
| *Someone else changed this item since you opened it* | Item yang sama diubah dari tempat lain (tab lain, atau edit langsung di GitHub). Versi terbaru sudah dimuat; isian Anda masih di form — periksa lalu simpan lagi. Perubahan pada item **lain** digabung otomatis. |
| *Some fields need fixing before saving* | Field bertanda merah perlu diperbaiki. |
| *Security token missing or expired* | Muat ulang halaman. |
| *Too many sign-in attempts* | Tunggu 15 menit. |
| *Server configuration problem: …* | Environment variable di Vercel belum lengkap/salah — lihat docs/DEPLOYMENT.md. |
| *GitHub refused …* | Token tidak punya izin Contents read/write untuk repo ini, atau sudah kedaluwarsa. |
