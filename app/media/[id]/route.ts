import { fetchDoc } from "@/lib/firestoreRest";
import { MEDIA_ID_RE } from "@/lib/media";

/**
 * Nyajiin gambar (flyer, cover artikel) yang disimpen sebagai base64 di
 * koleksi `media`. ID-nya acak dan isinya gak pernah diubah (upload baru =
 * ID baru), jadi aman di-cache selamanya di CDN Vercel. Firestore cuma kebaca
 * sekali per gambar, bukan tiap pengunjung.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!MEDIA_ID_RE.test(id)) return new Response("Not found", { status: 404 });

  const doc = await fetchDoc(`media/${id}`, 31536000);
  const data = typeof doc?.data === "string" ? doc.data : "";
  if (!data) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });

  const type = doc?.type === "image/png" ? "image/png" : "image/jpeg";
  const bytes = Buffer.from(data, "base64");
  return new Response(bytes, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
