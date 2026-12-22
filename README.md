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
- **Artikel.** Tulis di `/admin` (markdown ringan: `## judul`, `**tebal**`,
  `- poin`, `> kutipan`, `[teks](https://link)`), bisa draft atau tayang.
- Semua daftar (event, artikel, peserta) ada di kotak tinggi tetap yang scroll
  di dalam — halaman gak pernah memanjang tanpa ujung.

## Stack

Next.js 16 (App Router) + Tailwind 4 + Firebase (Auth Google + Firestore).
Gambar disimpen sebagai base64 di Firestore (`media/{id}`) dan disajikan lewat
`/media/<id>` dengan cache CDN selamanya — gak perlu Storage berbayar.

Halaman publik dirender di server lewat REST Firestore publik
(`lib/firestoreRest.ts`) dengan ISR 60 detik; panel admin minta revalidate
langsung tiap simpan.

## Setup sekali

1. **Firebase project** → bikin project baru (mis. `nobe-pawdel`), tambah
   *Web app*, salin config-nya.
2. **Authentication** → Sign-in method → aktifin **Google**.
   Settings → Authorized domains → tambah `nobepawdel.vercel.app`
   (dan domain preview Vercel kalau mau tes login di preview).
3. **Firestore** → Create database (mode production).
   Rules → tempel isi `firestore.rules` → Publish.
4. **Admin** → Firestore → Start collection `admins` → Document ID = email
   Google admin (persis), field bebas (mis. `role: "owner"`).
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
