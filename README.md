# NOBE Pawdel Club

Situs club padel **NOBE Pawdel Club** — *Now Begin Padel*. Live di
https://nobepawdel.vercel.app (Vercel deploy otomatis dari `main`).

## Fitur

- **Event dari flyer.** Upload flyer di `/admin` → jadi banner halaman event
  (`/events/<slug>`), lengkap dengan preview WhatsApp (og:image = flyer) dan
  tombol *Share ke WhatsApp*.
- **Daftar peserta pakai Google.** Pengunjung login Google di halaman event,
  isi nama (dan WA opsional), langsung masuk daftar. Daftar nama tampil publik;
  email + WA cuma kebaca admin.
- **Foto.** Tab Foto di `/admin`: pilih foto, langsung tayang di galeri
  beranda. Gak jadi artikel. Disimpen di `settings/gallery`.
- **Hasil main.** Tab Hasil: event terakhir langsung kebuka, isi poin, "Tayangin
  hasil". Bisa per match (poin, menang, dan bonus kehitung sendiri) atau total
  akhir. Panel yang sama juga muncul di tab Event kalau event-nya udah jalan. Podium beranda dan cerita recap-nya kebikin/keganti sendiri.
- **Klasemen musim & kartu pemain.** `/klasemen` jumlahin poin semua recap yang
  tayang, `/pemain/<nama>` nampilin kartu tiap orang plus gambar Story/Feed.
  Orang dicocokin dari nama, jadi ejaannya harus sama tiap sesi. Awal musim
  diatur di `lib/season.ts`.
- **Cerita (artikel).** Tab Cerita: "Recap event" nyusun cerita dari data event,
  klasemen, dan jawaban singkat; "Tulis bebas" buat markdown ringan (`## judul`,
  `**tebal**`, dst.). Selalu bisa dibaca dan diedit sebelum tayang.
- **Stiker "YUK MAIN!".** Nyapa di beranda, daftar event, dan cerita. Belum
  masuk: tiap situs dibuka lagi. Udah masuk: sekali sehari per event, kalau
  belum daftar.
- **Banner atas.** Dirakit otomatis dari event yang akan datang, cerita
  terbaru, dan galeri.
- **Beranda.** Tab Beranda: urutan section, yang disembunyiin, teks pembuka, dan
  foto kartu club. Disimpen di `settings/home`.
- Semua daftar (event, artikel, peserta) ada di kotak tinggi tetap yang scroll
  di dalam — halaman gak pernah memanjang tanpa ujung.

## Stack

Next.js 16 (App Router) + Tailwind 4 + Firebase (Auth Google + Firestore).
Gambar disimpen sebagai base64 di Firestore (`media/{id}`) dan disajikan lewat
`/media/<id>` (`?w=400` = versi kecil WebP) dengan cache CDN selamanya — gak perlu Storage berbayar.

Halaman publik dirender di server lewat REST Firestore publik
(`lib/firestoreRest.ts`) dengan ISR 60 detik; panel admin minta revalidate
langsung tiap simpan.

## Setup sekali

1. **Firebase project** → bikin project baru (mis. `nobe-pawdel`), tambah
   *Web app*, salin config-nya.
2. **Authentication** → Sign-in method → aktifin **Google**.
   Kolom *support email* wajib dipilih dulu, baru tombol Save nyala.
   Settings → Authorized domains → tambah `nobepawdel.vercel.app`
   (dan domain preview Vercel kalau mau tes login di preview).
3. **Firestore** → Create database (mode production).
   Database ID biarin `(default)`.
4. **Rules + admin** → Firestore → Rules → tempel isi `firestore.rules`,
   ganti `GANTI_EMAIL_ADMIN` jadi email Google admin (huruf kecil) → Publish.
   Itu akun **owner**. Emailnya cukup di console, jangan di-commit.
   Anggota tim lain gak usah lewat console: owner tinggal buka
   `/admin` → **Tim**, terus kasih role Admin atau Penulis.
5. **Vercel** → Settings → Environment Variables → isi config Firebase →
   Redeploy. Dua gaya nama sama-sama jalan: `NEXT_PUBLIC_FIREBASE_API_KEY`
   dst. (lihat `.env.local.example`), atau persis nama kunci firebaseConfig
   (`apiKey`, `authDomain`, `projectId`, `storageBucket`,
   `messagingSenderId`, `appId`, `measurementId`). Pemetaannya di
   `next.config.ts`.

## Dev lokal

```bash
cp .env.local.example .env.local   # isi nilainya
npm install
npm run dev
```
