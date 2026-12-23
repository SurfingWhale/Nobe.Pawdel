import type { StandingRow } from "./standings";

/** Skor per match disimpen sebagai tabel di isi cerita recap, sama kayak klasemen. */
export type Match = { a: string[]; b: string[]; sa: string; sb: string };
export type MatchSheet = { matches: Match[]; bonus: number };

const HEAD = "| Match | Tim 1 | Skor | Tim 2 |";
const TABLE_RE = /^\| Match \| Tim 1 \| Skor \| Tim 2 \|(?:\n\|.*)*/m;
const BONUS_RE = /^Pemain yang match-nya lebih dikit dapet bonus (\d+) poin per match yang kurang\.$/m;
const SECTION_RE = new RegExp(`${TABLE_RE.source}(?:\\n\\n${BONUS_RE.source.slice(1)})?`, "m");

/** "&" dan "|" dipakai buat misahin nama di tabel, jadi gak boleh ada di nama. */
export const cleanName = (v: string) => v.replace(/[|&\n]/g, " ").replace(/\s+/g, " ").trim();

const team = (names: string[]) => names.map(cleanName).filter(Boolean);
const isScore = (v: string) => /^\d{1,3}$/.test(v.trim());

/** Kenapa match ini belum bisa dihitung; kosong kalau udah lengkap. */
export function matchProblem(m: Match): string {
  const a = team(m.a);
  const b = team(m.b);
  if (!a.length || !b.length) return "pemainnya belum lengkap";
  if (a.length !== b.length) return "jumlah pemain dua timnya beda";
  if (new Set([...a, ...b]).size !== a.length + b.length) return "ada pemain yang kepilih dua kali";
  if (!isScore(m.sa) || !isScore(m.sb)) return "skornya belum lengkap";
  if (Number(m.sa) + Number(m.sb) === 0) return "skornya masih 0-0";
  return "";
}

/**
 * Poin tiap pemain = total skor timnya. Yang match-nya lebih dikit dari pemain
 * terbanyak dapet `bonus` buat tiap match yang kurang.
 */
export function tally({ matches, bonus }: MatchSheet): StandingRow[] {
  const sum = new Map<string, { played: number; won: number; points: number }>();
  for (const m of matches) {
    if (matchProblem(m)) continue;
    const sa = Number(m.sa);
    const sb = Number(m.sb);
    for (const [names, mine, other] of [[team(m.a), sa, sb], [team(m.b), sb, sa]] as const) {
      for (const name of names) {
        const s = sum.get(name) ?? { played: 0, won: 0, points: 0 };
        sum.set(name, { played: s.played + 1, won: s.won + (mine > other ? 1 : 0), points: s.points + mine });
      }
    }
  }
  const most = Math.max(0, ...[...sum.values()].map((s) => s.played));
  return [...sum]
    .map(([name, s]) => ({ name, played: s.played, won: s.won, points: s.points + (most - s.played) * bonus }))
    .sort((x, y) => y.points - x.points || y.won - x.won)
    .map((r) => ({ name: r.name, played: String(r.played), won: String(r.won), points: String(r.points) }));
}

export function buildMatches({ matches, bonus }: MatchSheet): string {
  const rows = matches.map((m, i) => `| ${i + 1} | ${team(m.a).join(" & ")} | ${Number(m.sa)}-${Number(m.sb)} | ${team(m.b).join(" & ")} |`);
  const note = bonus > 0 ? `\n\nPemain yang match-nya lebih dikit dapet bonus ${bonus} poin per match yang kurang.` : "";
  return [HEAD, ...rows].join("\n") + note;
}

export function readMatches(body: string): MatchSheet {
  const src = body.replace(/\r\n/g, "\n");
  const table = src.match(TABLE_RE)?.[0];
  if (!table) return { matches: [], bonus: 0 };
  const matches = table.split("\n").slice(1).map((l) => {
    const [, a = "", score = "", b = ""] = l.split("|").slice(1, -1).map((c) => c.trim());
    const [sa = "", sb = ""] = score.split("-");
    return { a: a.split(" & "), b: b.split(" & "), sa: sa.trim(), sb: sb.trim() };
  });
  return { matches, bonus: Number(src.match(SECTION_RE)?.[1] ?? 0) };
}

/** Ganti skor match yang lama, atau taruh pas di bawah klasemen kalau belum ada. */
export function putMatches(body: string, sheet: MatchSheet): string {
  const src = body.replace(/\r\n/g, "\n");
  const block = buildMatches(sheet);
  if (TABLE_RE.test(src)) return src.replace(SECTION_RE, () => block);
  const section = `## Skor per match\n\n${block}`;
  const standings = /^\| # \| Nama \|.*(?:\n\|.*)*/m;
  return standings.test(src) ? src.replace(standings, (t) => `${t}\n\n${section}`) : `${src.trimEnd()}\n\n${section}`;
}
