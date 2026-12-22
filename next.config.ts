import type { NextConfig } from "next";

/**
 * Config Firebase boleh dipasang di Vercel pakai dua gaya nama:
 *  - NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_PROJECT_ID, ...
 *  - persis nama kunci firebaseConfig: apiKey, projectId, ...
 * Gaya kedua gak otomatis kebaca di browser (Next cuma ngirim yang
 * berawalan NEXT_PUBLIC_), jadi di sini dipetain ke nama NEXT_PUBLIC_*
 * pas build. Nilainya memang publik (ikut ke browser), bukan rahasia.
 */
/**
 * Nilai yang di-copy langsung dari snippet firebaseConfig sering kebawa
 * tanda kutip dan koma di ujungnya (`"AIza...",`). Itu dibersihin di sini,
 * kalau nggak Firebase nolak kuncinya.
 */
const clean = (raw: string) => {
  let v = raw.trim();
  for (let i = 0; i < 3; i++) {
    v = v.replace(/[,;]+$/, "").trim();
    v = v.replace(/^["'`]+|["'`]+$/g, "").trim();
  }
  return v;
};

const pick = (...names: string[]) => {
  for (const n of names) {
    const v = process.env[n];
    if (v && clean(v)) return clean(v);
  }
  return "";
};

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_FIREBASE_API_KEY: pick("NEXT_PUBLIC_FIREBASE_API_KEY", "apiKey"),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: pick("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", "authDomain"),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: pick("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "projectId"),
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: pick("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", "storageBucket"),
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: pick("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", "messagingSenderId"),
    NEXT_PUBLIC_FIREBASE_APP_ID: pick("NEXT_PUBLIC_FIREBASE_APP_ID", "appId"),
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: pick("NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID", "measurementId"),
  },
};

export default nextConfig;
