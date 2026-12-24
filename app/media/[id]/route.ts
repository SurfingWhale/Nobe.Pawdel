import { fetchDoc } from "@/lib/firestoreRest";
import sharp from "sharp";
import { MEDIA_ID_RE, WIDTHS } from "@/lib/media";

/**
 * Nyajiin gambar (flyer, cover artikel) yang disimpen sebagai base64 di
 * koleksi `media`. ID-nya acak dan isinya gak pernah diubah (upload baru =
 * ID baru), jadi aman di-cache selamanya di CDN Vercel. Firestore cuma kebaca
 * sekali per gambar, bukan tiap pengunjung.
 *
 * ?w=400 = versi kecil (WebP). Tanpa itu: gambar asli, buat pop-up foto dan
 * preview link.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!MEDIA_ID_RE.test(id)) return new Response("Not found", { status: 404 });

  const doc = await fetchDoc(`media/${id}`, 31536000);
  const data = typeof doc?.data === "string" ? doc.data : "";
  if (!data) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });

  let type = doc?.type === "image/png" ? "image/png" : "image/jpeg";
  let bytes: Buffer = Buffer.from(data, "base64");
  const w = Number(new URL(req.url).searchParams.get("w"));
  if (WIDTHS.includes(w)) {
    try {
      const small = await sharp(bytes).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
      if (small.length < bytes.length) [bytes, type] = [small, "image/webp"];
    } catch (e) {
      console.error("[media] gagal ngecilin, pakai aslinya:", e);
    }
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
