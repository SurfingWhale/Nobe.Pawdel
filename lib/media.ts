/** URL gambar yang disimpen di koleksi `media` (dilayani app/media/[id]). */
export function mediaUrl(id: string): string {
  return `/media/${id}`;
}

export const MEDIA_ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
