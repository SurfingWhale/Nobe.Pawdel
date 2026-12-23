"use client";

/**
 * Ngecilin gambar di browser sebelum disimpen.
 *
 * Flyer disimpen sebagai base64 di dokumen Firestore (batas 1 MiB per
 * dokumen), jadi gak perlu setup storage terpisah. Base64 nambah ±33%,
 * makanya target ukurannya di bawah 900 rb karakter.
 *
 * Dua versi dibikin dari satu upload:
 *  - full: buat banner di halaman event (lebar maks 1600px)
 *  - og:   buat preview link WhatsApp. WA sering gak mau nampilin gambar
 *          preview yang di atas ±300 kB, jadi yang ini dijaga kecil.
 */
export type Prepared = { data: string; w: number; h: number; bytes: number };

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      /* jatuh ke <img> di bawah (mis. HEIC di beberapa browser) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encode(
  src: ImageBitmap | HTMLImageElement,
  maxW: number,
  maxChars: number,
): Prepared {
  const sw = "naturalWidth" in src ? src.naturalWidth : src.width;
  const sh = "naturalHeight" in src ? src.naturalHeight : src.height;
  let scale = Math.min(1, maxW / sw);
  for (let attempt = 0; attempt < 8; attempt++) {
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // PNG transparan → latar putih, bukan hitam
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(src, 0, 0, w, h);
    for (const q of [0.86, 0.78, 0.7, 0.6]) {
      const dataUrl = canvas.toDataURL("image/jpeg", q);
      const data = dataUrl.slice(dataUrl.indexOf(",") + 1);
      if (data.length <= maxChars) {
        return { data, w, h, bytes: Math.round((data.length * 3) / 4) };
      }
    }
    scale *= 0.8;
  }
  throw new Error("Gambarnya kegedean, coba file yang lebih kecil.");
}

/** Foto di dalam artikel: satu versi aja, gak perlu versi preview WA. */
export async function preparePhoto(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("File-nya harus gambar.");
  return encode(await loadBitmap(file), 1400, 600_000);
}

export async function prepareImage(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("File-nya harus gambar.");
  const src = await loadBitmap(file);
  const full = encode(src, 1600, 900_000);
  const og = encode(src, 900, 280_000);
  return { full, og };
}
