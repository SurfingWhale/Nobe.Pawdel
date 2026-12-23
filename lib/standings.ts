/** Klasemen disimpen sebagai tabel di dalam isi artikel, diurutin dari poin. */
export type StandingRow = { name: string; played: string; won: string; points: string };

const HEAD = "| # | Nama | Main | Menang | Poin |";
const BLOCK_RE = /^\| # \| Nama \| Main \| Menang \| Poin \|(?:\n\|.*)*/m;

const cell = (v: string) => v.replace(/[|\n]/g, " ").trim();
export const n = (v: string) => Number(v.replace(",", ".")) || 0;

export function buildStandings(rows: StandingRow[]): string {
  const sorted = rows
    .filter((r) => r.name.trim())
    .sort((a, b) => n(b.points) - n(a.points) || n(b.won) - n(a.won));
  return [
    HEAD,
    ...sorted.map((r, i) => `| ${i + 1} | ${cell(r.name)} | ${cell(r.played) || "-"} | ${cell(r.won) || "-"} | ${cell(r.points) || "0"} |`),
  ].join("\n");
}

/** Baca klasemen yang udah ada di artikel biar bisa diedit lagi. */
export function readStandings(body: string): StandingRow[] {
  const m = body.replace(/\r\n/g, "\n").match(BLOCK_RE);
  if (!m) return [];
  const blank = (v = "") => (v === "-" ? "" : v);
  return m[0]
    .split("\n")
    .slice(1)
    .map((l) => l.split("|").slice(1, -1).map((c) => c.trim()))
    .map(([, name = "", played, won, points = ""]) => ({ name, played: blank(played), won: blank(won), points }));
}

/** Ganti klasemen lama, atau tambahin di akhir kalau belum ada. */
export function putStandings(body: string, rows: StandingRow[]): string {
  const table = buildStandings(rows);
  const src = body.replace(/\r\n/g, "\n");
  if (BLOCK_RE.test(src)) return src.replace(BLOCK_RE, () => table);
  return `${src.trimEnd()}\n\n## Klasemen\n\n${table}\n`.trimStart();
}
