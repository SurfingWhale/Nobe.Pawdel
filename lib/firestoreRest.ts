import "server-only";
import { eventState } from "./format";
import type { Article, ClubEvent } from "./types";

/**
 * Baca Firestore dari server lewat REST publik, tanpa SDK dan tanpa kunci.
 *
 * Halaman event dan artikel dirender di server supaya judul, isi, dan
 * gambar flyer-nya ada di HTML. Itu yang dibaca WhatsApp waktu bikin preview
 * link, dan yang dibaca Google. Kalau cuma dibaca di browser, preview WA
 * bakal kosong.
 *
 * Semua koleksi yang dibaca di sini memang `allow read` publik di
 * firestore.rules (artikel cuma yang `published == true`).
 */
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const BASE = PROJECT_ID
  ? `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`
  : null;

export const firestoreReady = Boolean(BASE);

type Fields = Record<string, Record<string, unknown>>;

function decode(value: Record<string, unknown>): unknown {
  if ("nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) {
    const arr = value.arrayValue as { values?: Record<string, unknown>[] };
    return (arr.values ?? []).map(decode);
  }
  if ("mapValue" in value) {
    const map = value.mapValue as { fields?: Fields };
    return decodeFields(map.fields ?? {});
  }
  return null;
}

function decodeFields(fields: Fields): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = decode(v);
  return out;
}

export async function fetchDoc(
  path: string,
  revalidate = 60,
): Promise<Record<string, unknown> | null> {
  if (!BASE) return null;
  try {
    const res = await fetch(`${BASE}/${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Fields };
    return decodeFields(json.fields ?? {});
  } catch (e) {
    console.error(`[firestoreRest] gagal baca ${path}:`, e);
    return null;
  }
}

async function runQuery(
  structuredQuery: Record<string, unknown>,
  revalidate = 60,
): Promise<Record<string, unknown>[]> {
  if (!BASE) return [];
  try {
    const res = await fetch(`${BASE}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery }),
      next: { revalidate },
    });
    if (!res.ok) {
      console.error("[firestoreRest] runQuery", res.status, await res.text());
      return [];
    }
    const rows = (await res.json()) as { document?: { fields?: Fields } }[];
    return rows
      .filter((r) => r.document)
      .map((r) => decodeFields(r.document!.fields ?? {}));
  } catch (e) {
    console.error("[firestoreRest] runQuery gagal:", e);
    return [];
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : 0);

export function toEvent(d: Record<string, unknown>): ClubEvent {
  return {
    slug: str(d.slug),
    title: str(d.title),
    date: str(d.date),
    time: str(d.time),
    location: str(d.location),
    description: str(d.description),
    flyerId: str(d.flyerId),
    ogId: str(d.ogId),
    flyerW: num(d.flyerW),
    flyerH: num(d.flyerH),
    quota: num(d.quota),
    status: d.status === "closed" ? "closed" : "open",
    createdAt: str(d.createdAt),
    updatedAt: str(d.updatedAt),
  };
}

export function toArticle(d: Record<string, unknown>): Article {
  return {
    slug: str(d.slug),
    title: str(d.title),
    excerpt: str(d.excerpt),
    body: str(d.body),
    coverId: str(d.coverId),
    ogId: str(d.ogId),
    published: d.published === true,
    publishedAt: str(d.publishedAt),
    updatedAt: str(d.updatedAt),
  };
}

export async function listEvents(): Promise<ClubEvent[]> {
  const rows = await runQuery({
    from: [{ collectionId: "events" }],
    limit: 300,
  });
  return rows.map(toEvent).filter((e) => e.slug);
}

export async function getEvent(slug: string): Promise<ClubEvent | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const d = await fetchDoc(`events/${slug}`);
  return d ? toEvent(d) : null;
}

export async function listArticles(): Promise<Article[]> {
  const rows = await runQuery({
    from: [{ collectionId: "articles" }],
    where: {
      fieldFilter: {
        field: { fieldPath: "published" },
        op: "EQUAL",
        value: { booleanValue: true },
      },
    },
    limit: 300,
  });
  return rows
    .map(toArticle)
    .filter((a) => a.slug)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getArticle(slug: string): Promise<Article | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const d = await fetchDoc(`articles/${slug}`);
  if (!d) return null;
  const a = toArticle(d);
  return a.published ? a : null;
}

/** Nama + foto yang udah daftar (datanya emang publik di halaman event). */
export async function listJoined(slug: string): Promise<{ name: string; photo: string }[]> {
  if (!BASE || !/^[a-z0-9-]{1,80}$/.test(slug)) return [];
  try {
    const res = await fetch(`${BASE}/events/${slug}/participants?pageSize=300`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const json = (await res.json()) as { documents?: { fields?: Fields }[] };
    return (json.documents ?? []).map((d) => {
      const f = decodeFields(d.fields ?? {});
      const photo = str(f.photoURL);
      return { name: str(f.name), photo: photo.startsWith("https://") ? photo : "" };
    });
  } catch (e) {
    console.error("[firestoreRest] peserta gagal:", e);
    return [];
  }
}

/** Event yang belum kelar duluan (terdekat dulu), lalu yang sudah lewat. */
export function splitEvents(events: ClubEvent[]) {
  const done = (e: ClubEvent) => eventState(e.date, e.time) === "done";
  return {
    upcoming: events.filter((e) => !done(e)).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)),
    past: events.filter(done).sort((a, b) => b.date.localeCompare(a.date)),
  };
}
