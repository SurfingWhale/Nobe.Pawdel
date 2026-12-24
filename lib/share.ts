/** Ukuran banner share. `og` dipakai semua preview link, sisanya buat diunggah. */
export const FORMATS = {
  og: { w: 1200, h: 630 },
  feed: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
} as const;
export type Format = keyof typeof FORMATS;

export const isFormat = (v: string): v is Format => Object.hasOwn(FORMATS, v);

/** Angka versi dari waktu update, biar platform ambil banner baru habis diedit. */
const version = (iso: string) => String(Date.parse(iso) || 0);

export function shareImage(kind: "events" | "articles", item: { slug: string; updatedAt: string }, format: Format) {
  return `/share/${kind}/${item.slug}/${format}?v=${version(item.updatedAt)}`;
}

export function catalogImage(events: { updatedAt: string }[], today: string, format: Format) {
  const last = events.reduce((m, e) => (e.updatedAt > m ? e.updatedAt : m), "");
  return `/share/katalog/${format}?v=${today}-${events.length}-${version(last)}`;
}

export function playerImage(p: { slug: string; rank: number; points: number; sessions: number }, format: Format) {
  return `/share/pemain/${p.slug}/${format}?v=${p.rank}-${p.points}-${p.sessions}`;
}
