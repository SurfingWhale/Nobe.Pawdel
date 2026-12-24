import { formatIsoDate } from "./format";
import { matchProblem, readMatches } from "./matches";
import { n, readStandings } from "./standings";
import type { Article } from "./types";

/** Musim baru: ganti nama & tanggal mulainya. Sesi sebelum tanggal ini gak dihitung. */
export const SEASON = { name: "Musim 1", from: "2026-12-01" };

export type SeasonRow = { slug: string; name: string; sessions: number; played: number; won: number; points: number };
export type SeasonSession = { slug: string; title: string; date: string; winner: string };

/** "Kak Rona" → "kak-rona": alamat kartu pemain, sekaligus kunci pencocokan nama. */
export function playerSlug(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
const keyOf = (name: string) => playerSlug(name) || name.trim().toLowerCase();

const inSeason = (articles: Article[]) =>
  articles.filter((a) => a.published && a.publishedAt >= SEASON.from).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

/** Tanggal main ditulis di pembuka recap; kalau gak ada, pakai tanggal tayang. */
const playedOn = (a: Article) => /\b\d{1,2} [A-Z][a-z]+ 20\d{2}\b/.exec(a.body)?.[0] ?? formatIsoDate(a.publishedAt);
const sessionTitle = (a: Article) => a.title.replace(/^Recap /, "");

/**
 * Jumlahin klasemen semua sesi yang udah tayang. Orang dicocokin dari nama
 * (huruf besar/kecil dan spasi dobel diabaikan), jadi ejaannya harus sama.
 */
export function seasonTable(articles: Article[]): { rows: SeasonRow[]; sessions: SeasonSession[] } {
  const people = new Map<string, SeasonRow>();
  const sessions: SeasonSession[] = [];
  for (const a of inSeason(articles)) {
    const table = readStandings(a.body).filter((r) => r.name);
    if (!table.length) continue;
    const seen = new Set<string>();
    for (const r of table) {
      const name = r.name.replace(/\s+/g, " ").trim();
      const key = keyOf(name);
      const p = people.get(key) ?? { slug: playerSlug(name), name, sessions: 0, played: 0, won: 0, points: 0 };
      if (!seen.has(key)) p.sessions += 1;
      seen.add(key);
      p.played += n(r.played);
      p.won += n(r.won);
      p.points += n(r.points);
      people.set(key, p);
    }
    sessions.push({ slug: a.slug, title: sessionTitle(a), date: playedOn(a), winner: table[0].name });
  }
  const rows = [...people.values()]
    .map((p) => ({ ...p, points: Math.round(p.points * 100) / 100 }))
    .sort((a, b) => b.points - a.points || b.won - a.won || a.name.localeCompare(b.name));
  return { rows, sessions };
}

export type PlayerSession = { slug: string; title: string; date: string; place: number; points: string };
export type Player = SeasonRow & {
  rank: number;
  of: number;
  history: PlayerSession[];
  /** Cuma keisi dari sesi yang skornya dicatat per match. */
  partner: { name: string; slug: string; played: number; won: number } | null;
};

export function getPlayer(articles: Article[], slug: string): Player | null {
  const { rows } = seasonTable(articles);
  const at = rows.findIndex((r) => r.slug && r.slug === slug);
  if (at < 0) return null;
  const history: PlayerSession[] = [];
  const partners = new Map<string, { name: string; slug: string; played: number; won: number }>();
  for (const a of inSeason(articles)) {
    const table = readStandings(a.body).filter((r) => r.name);
    const i = table.findIndex((r) => playerSlug(r.name) === slug);
    if (i < 0) continue;
    history.push({ slug: a.slug, title: sessionTitle(a), date: playedOn(a), place: i + 1, points: table[i].points });
    for (const m of readMatches(a.body).matches) {
      if (matchProblem(m)) continue;
      for (const [team, mine, other] of [[m.a, m.sa, m.sb], [m.b, m.sb, m.sa]] as const) {
        if (!team.some((x) => playerSlug(x) === slug)) continue;
        for (const x of team) {
          const k = playerSlug(x);
          if (!k || k === slug) continue;
          const p = partners.get(k) ?? { name: x, slug: k, played: 0, won: 0 };
          partners.set(k, { ...p, played: p.played + 1, won: p.won + (Number(mine) > Number(other) ? 1 : 0) });
        }
      }
    }
  }
  const partner = [...partners.values()].sort((x, y) => y.played - x.played || y.won - x.won || x.name.localeCompare(y.name))[0] ?? null;
  return { ...rows[at], rank: at + 1, of: rows.length, history, partner };
}
