/** Bagian beranda yang bisa diurutin dan disembunyiin dari panel admin. */
export const HOME_SECTIONS = {
  podium: "Podium juara",
  gallery: "Galeri foto",
  stories: "Cerita",
  flyers: "Event lainnya",
  club: "Kartu club",
  kit: "Club kit",
} as const;
export type HomeSection = keyof typeof HOME_SECTIONS;
const ALL = Object.keys(HOME_SECTIONS) as HomeSection[];

/** Dokumen settings/home (admin). Fotonya terpisah di settings/gallery. */
export type HomeSettings = {
  cards: string[]; // 3 foto kartu club; "" = otomatis
  intro: string; // "" = teks bawaan
  hidden: HomeSection[];
  order: HomeSection[];
};

export const MAX_GALLERY = 40;
export const DEFAULT_INTRO =
  "Club padel buat yang baru pegang raket sampai yang udah hafal tiap pantulan kaca. Datang, main, ketawa, ulang minggu depan.";

const ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const sections = (v: unknown) => [...new Set(strings(v))].filter((k): k is HomeSection => Object.hasOwn(HOME_SECTIONS, k));

export function parseHomeSettings(d: Record<string, unknown> | null | undefined): HomeSettings {
  const cards = strings(d?.cards).map((id) => (ID_RE.test(id) ? id : ""));
  const order = sections(d?.order);
  return {
    cards: [0, 1, 2].map((i) => cards[i] ?? ""),
    intro: typeof d?.intro === "string" ? d.intro.trim().slice(0, 240) : "",
    hidden: sections(d?.hidden),
    order: [...order, ...ALL.filter((k) => !order.includes(k))],
  };
}

/** null = galeri belum pernah diatur, jadi foto diambil dari cerita. */
export function parseGallery(d: Record<string, unknown> | null | undefined): string[] | null {
  if (!d) return null;
  return [...new Set(strings(d.photos).filter((id) => ID_RE.test(id)))].slice(0, MAX_GALLERY);
}

/** Isi galeri dan kartu yang beneran tampil, termasuk pilihan otomatisnya. */
export function resolveHomePhotos(cards: string[], gallery: string[] | null, articlePhotos: string[]) {
  const auto = [...new Set(articlePhotos)];
  const photos = gallery ?? auto.slice(0, 12);
  const pool = photos.length >= 3 ? photos : auto;
  return { photos, cards: cards.map((id, i) => id || pool[pool.length - 1 - i] || "") };
}
