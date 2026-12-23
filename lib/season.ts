import { formatIsoDate } from "./format";
import { n, readStandings } from "./standings";
import type { Article } from "./types";

/** Musim baru: ganti nama & tanggal mulainya. Sesi sebelum tanggal ini gak dihitung. */
export const SEASON = { name: "Musim 1", from: "2026-12-01" };

export type SeasonRow = { name: string; sessions: number; played: number; won: number; points: number };
export type SeasonSession = { slug: string; title: string; date: string; winner: string };

/**
 * Jumlahin klasemen semua sesi yang udah tayang. Orang dicocokin dari nama
 * (huruf besar/kecil dan spasi dobel diabaikan), jadi ejaannya harus sama.
 */
export function seasonTable(articles: Article[]): { rows: SeasonRow[]; sessions: SeasonSession[] } {
  const people = new Map<string, SeasonRow>();
  const sessions: SeasonSession[] = [];
  const list = articles.filter((a) => a.published && a.publishedAt >= SEASON.from).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  for (const a of list) {
    const table = readStandings(a.body).filter((r) => r.name);
    if (!table.length) continue;
    const seen = new Set<string>();
    for (const r of table) {
      const name = r.name.replace(/\s+/g, " ").trim();
      const key = name.toLowerCase();
      const p = people.get(key) ?? { name, sessions: 0, played: 0, won: 0, points: 0 };
      if (!seen.has(key)) p.sessions += 1;
      seen.add(key);
      p.played += n(r.played);
      p.won += n(r.won);
      p.points += n(r.points);
      people.set(key, p);
    }
    // Tanggal main ditulis di pembuka recap; kalau gak ada, pakai tanggal tayang.
    const date = /\b\d{1,2} [A-Z][a-z]+ 20\d{2}\b/.exec(a.body)?.[0] ?? formatIsoDate(a.publishedAt);
    sessions.push({ slug: a.slug, title: a.title.replace(/^Recap /, ""), date, winner: table[0].name });
  }
  const rows = [...people.values()]
    .map((p) => ({ ...p, points: Math.round(p.points * 100) / 100 }))
    .sort((a, b) => b.points - a.points || b.won - a.won || a.name.localeCompare(b.name));
  return { rows, sessions };
}
