import { dateParts, slugify } from "./format";
import { buildMatches, putMatches, type MatchSheet } from "./matches";
import { buildStandings, putStandings, readStandings, type StandingRow } from "./standings";
import type { ClubEvent } from "./types";

/**
 * Nyusun cerita recap dari data event + jawaban singkat admin. Isinya cuma
 * dari yang diisi: gak ada fakta yang dikarang.
 */
export const MOODS = {
  rame: { label: "Rame & ketawa", text: "Dari match pertama lapangannya udah rame, lebih banyak ketawanya daripada diamnya." },
  sengit: { label: "Sengit", text: "Malam ini mainnya sengit, banyak poin yang direbut sampai bola terakhir." },
  santai: { label: "Santai", text: "Mainnya santai, gak ada yang buru-buru, yang penting semua kebagian lapangan." },
  baru: { label: "Banyak muka baru", text: "Banyak muka baru yang ikut, dan semuanya langsung nyatu di lapangan." },
} as const;
export type Mood = keyof typeof MOODS;

export type RecapInput = {
  event: Pick<ClubEvent, "title" | "date" | "time" | "location">;
  mood: Mood | "";
  rows: StandingRow[];
  moment: string;
  quote: string;
  quoteBy: string;
  photoIds: string[];
  sheet?: MatchSheet;
};

const num = (v: string) => Number(v.replace(",", ".")) || 0;

const ranked = (rows: StandingRow[]) =>
  rows.filter((x) => x.name.trim()).sort((a, b) => num(b.points) - num(a.points) || num(b.won) - num(a.won));
const top3 = (rows: StandingRow[]) => ranked(rows).map((x) => ({ name: x.name.trim(), pts: num(x.points) }));

/** Kalimat juara; kosong kalau skornya belum cukup. */
export function winnerText(rows: StandingRow[]): string {
  const [a, b, c] = top3(rows);
  if (!a || !b || a.pts <= 0) return "";
  const gap = a.pts - b.pts;
  const s = [`**${a.name}** keluar jadi juara dengan ${a.pts} poin.`];
  if (gap === 0) s.push(`Poinnya sama persis dengan **${b.name}**.`);
  else s.push(gap <= 3 ? `Tipis banget, cuma beda ${gap} poin dari **${b.name}** (${b.pts}).` : `**${b.name}** nyusul di posisi dua dengan ${b.pts} poin.`);
  if (c) s.push(`Posisi tiga diisi **${c.name}** (${c.pts}).`);
  const top = Math.max(...rows.map((x) => num(x.won)));
  const winners = rows.filter((x) => num(x.won) === top);
  if (top > 0 && winners.length === 1 && winners[0].name.trim() !== a.name) {
    s.push(`Yang paling banyak menang justru **${winners[0].name.trim()}**, ${top} match.`);
  }
  return s.join(" ");
}

function winnerExcerpt(rows: StandingRow[]): string {
  const [a, b, c] = top3(rows);
  return a && b && a.pts > 0 ? `${a.name} juara, disusul ${b.name}${c ? ` dan ${c.name}` : ""}. Cek cerita dan klasemen lengkapnya.` : "";
}

/** Cerita ini recap-nya event itu? Judul event bisa kembar, jadi tanggalnya ikut dicek. */
export function isRecapOf(a: { slug: string; body: string }, event: Pick<ClubEvent, "title" | "date">): boolean {
  return a.slug.startsWith(slugify(`Recap ${event.title.trim()}`)) && a.body.includes(dateParts(event.date).full);
}

/** Ganti skor di cerita yang udah ada. Kalimat juara ikut diganti, asal belum ditulis ulang manual. */
export function swapResult(a: { body: string; excerpt: string }, rows: StandingRow[], sheet?: MatchSheet): { body: string; excerpt: string } {
  const old = readStandings(a.body);
  const was = winnerText(old);
  const table = putStandings(a.body, rows);
  const body = sheet ? putMatches(table, sheet) : table;
  return {
    body: was ? body.replace(was, () => winnerText(rows)) : body,
    excerpt: a.excerpt === winnerExcerpt(old) || !a.excerpt ? winnerExcerpt(rows) : a.excerpt,
  };
}

export function composeRecap(r: RecapInput): { title: string; excerpt: string; body: string } {
  const { event } = r;
  const rows = ranked(r.rows);
  const evening = Number(event.time.slice(0, 2)) >= 18;
  const blocks: string[] = [];

  const mood = r.mood ? MOODS[r.mood].text : "";
  blocks.push(
    [
      `**${event.title.trim()}** digelar ${dateParts(event.date).full}${event.time ? `, jam ${event.time}` : ""}${event.location ? `, di **${event.location}**` : ""}.`,
      evening ? mood : mood.replace("Malam ini mainnya", "Mainnya"),
    ].filter(Boolean).join(" "),
  );

  const winner = winnerText(rows);
  if (winner) blocks.push(winner);

  if (r.moment.trim()) blocks.push("## Momen paling diinget", r.moment.trim());
  if (r.quote.trim()) {
    const quote = r.quote.trim().replace(/\s*\n\s*/g, " ").replace(/^["“]|["”]$/g, "");
    blocks.push(`> “${quote}”${r.quoteBy.trim() ? `\n> **${r.quoteBy.trim()}**` : ""}`);
  }
  if (rows.length) blocks.push("## Klasemen", buildStandings(rows));
  if (r.sheet?.matches.length) blocks.push("## Skor per match", buildMatches(r.sheet));
  if (r.photoIds.length) blocks.push("## Galeri", r.photoIds.map((id) => `![](/media/${id})`).join("\n"));
  blocks.push("Mau ikut sesi berikutnya? Cek jadwalnya di menu Event.");

  return {
    title: `Recap ${event.title.trim()}`.slice(0, 160),
    excerpt: winnerExcerpt(rows)
      || `Cerita dari ${event.title.trim()}${event.location ? ` di ${event.location}` : ""}.`.slice(0, 300),
    body: blocks.join("\n\n"),
  };
}
