/** URL gambar yang disimpen di koleksi `media` (dilayani app/media/[id]). */
export function mediaUrl(id: string): string {
  return `/media/${id}`;
}

/** Lebar yang disediain server. Selain ini dikasih gambar aslinya. */
export const WIDTHS = [200, 400, 640, 900, 1200];

/**
 * Atribut <img> biar HP cuma ngunduh ukuran yang kepakai. `sizes` = lebar
 * gambar di layar (sengaja dibilang agak kecil buat layar 3x: bedanya gak
 * keliatan, unduhannya jauh lebih enteng). srcSet ditaruh sebelum src, kalau kebalik Safari ngunduh dua kali.
 */
export function pic(src: string, sizes: string) {
  if (!src.startsWith("/media/")) return { src };
  return { sizes, srcSet: WIDTHS.map((w) => `${src}?w=${w} ${w}w`).join(", "), src: `${src}?w=640` };
}

export const MEDIA_ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
