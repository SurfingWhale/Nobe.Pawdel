import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

/**
 * Dipanggil panel admin habis simpan event/artikel, biar halaman publik
 * langsung keganti tanpa nunggu 60 detik.
 *
 * Cek admin tanpa kunci rahasia: ID token Firebase si pemanggil dipakai buat
 * baca dokumen admins/{email} langsung ke Firestore. Rules-nya cuma ngizinin
 * pemilik email itu sendiri baca, dan Firestore sendiri yang verifikasi
 * token-nya. Kalau kebaca → dia admin.
 */
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const PATH_RE = /^\/(events|articles)(\/[a-z0-9-]{1,80})?$|^\/$/;

function emailFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const email = token ? emailFromToken(token) : null;
  if (!PROJECT_ID || !email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/admins/${encodeURIComponent(email)}`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let paths: unknown;
  try {
    ({ paths } = await req.json());
  } catch {
    return NextResponse.json({ error: "bad-json" }, { status: 400 });
  }
  const list = Array.isArray(paths) ? paths.filter((p): p is string => typeof p === "string" && PATH_RE.test(p)).slice(0, 10) : [];
  for (const p of list) revalidatePath(p);
  return NextResponse.json({ revalidated: list });
}
